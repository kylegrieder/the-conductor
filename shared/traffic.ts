export interface Traffic {
    // From 0 for empty roads to 1 for full ones.
    readonly level: number;
    // From 0 for standing still to 1 for a clear road.
    readonly pace: number;
    // Only when it was measured.
    readonly mph?: number;
}

// Percent of a day's trips in each hour, for urban interstates across the United States.
// Source: FHWA, Our Nation's Highways 2026, table 3-7.
const WEEKDAY = [
    0.9, 0.6, 0.6, 0.7, 1.4, 3.0, 5.1, 6.4, 6.0, 5.4, 5.3, 5.5, 5.8, 6.0, 6.5, 7.0, 7.2, 6.9, 5.5,
    4.3, 3.4, 2.8, 2.1, 1.5,
] as const;
const WEEKEND = [
    1.6, 1.1, 0.9, 0.8, 0.9, 1.4, 2.2, 3.0, 4.1, 5.3, 6.3, 6.9, 7.2, 7.2, 7.2, 7.1, 6.9, 6.6, 5.9,
    5.0, 4.2, 3.5, 2.8, 2.0,
] as const;
const BUSIEST = 7.2;
const CLEAR_ROAD_MPH = 60;
const SLOWEST = 0.1;
const HALF_HOUR_MS = 1_800_000;
// Leaves room for a jam to look fuller than a busy but moving road.
const FULL_WHEN_MOVING = 0.6;

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});

function clockParts(at: number) {
    const parts = clock.formatToParts(at);
    return (type: string) => parts.find((entry) => entry.type === type)?.value ?? '';
}

function shareInHour(at: number): number {
    const part = clockParts(at);
    const day = /^S/.test(part('weekday')) ? WEEKEND : WEEKDAY;
    return (day[Number(part('hour'))] ?? 0) / BUSIEST;
}

// Each figure covers a whole hour, so it belongs to the middle of it.
function usualFlow(at: number): number {
    const [from, to] = [shareInHour(at - HALF_HOUR_MS), shareInHour(at + HALF_HOUR_MS)];
    return from + (to - from) * (Number(clockParts(at - HALF_HOUR_MS)('minute')) / 60);
}

// Anything but a speed above zero was not measured.
export function paceAt(mph = 0): number {
    return mph > 0 ? Math.min(Math.max(mph / CLEAR_ROAD_MPH, SLOWEST), 1) : 1;
}

export function trafficAt(at: number, mph?: number): Traffic {
    const pace = paceAt(mph);
    // The same number of cars an hour takes up more road when they move slowly.
    const level = Math.min((usualFlow(at) * FULL_WHEN_MOVING) / pace, 1);
    return { level, pace, ...(mph === undefined ? {} : { mph }) };
}

export function trafficNote({ mph }: Traffic, past = false): string {
    if (mph === undefined) return 'Car speeds are typical, not live.';
    return `Cars ${past ? 'kept' : 'keep'} pace with the I-5, ${Math.round(mph)} mph by Caltrans.`;
}
