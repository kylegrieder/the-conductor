import type { Vector2, Vector3 } from 'three';

// Shares of the rooms, from 0 to 1: those not yet in bed, and those up again.
export interface Bedtime {
    readonly late: number;
    readonly early: number;
}

type Point = readonly [hour: number, share: number];

// Counted on past midnight. A few people leave a light on all night.
const TO_BED: readonly Point[] = [
    [23, 1],
    [23.5, 0.86],
    [24, 0.64],
    [24.5, 0.38],
    [25, 0.15],
    [25.5, 0.05],
];
const TO_RISE: readonly Point[] = [
    [5, 0],
    [5.5, 0.08],
    [6, 0.2],
    [6.5, 0.36],
    [7, 0.52],
];
// By now it is light outside all year, so the lights can change without being seen.
const NOON = 12;

function shareAt(points: readonly Point[], hour: number): number {
    const next = points.findIndex(([at]) => at > hour);
    const [to, from] = [points[next], points[next - 1]];
    if (!to) return points.at(-1)?.[1] ?? 1;
    if (!from) return to[1];
    return from[1] + ((to[1] - from[1]) * (hour - from[0])) / (to[0] - from[0]);
}

// When the stores of Downtown Disney close, on average at eleven, and how long the last lights take.
const CLOSING = [22, 23, 24] as const;
const LAST_LIGHTS = 0.25;
// They open by daylight.
const OPENING = 8;

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});

function hourAt(ms: number): number {
    const [hours = 0, minutes = 0] = clock.format(ms).split(':').map(Number);
    return hours + (minutes + (ms % 60_000) / 60_000) / 60;
}

// How much is still lit in the stores that close at ten, at eleven and at midnight.
export function openAt(ms: number): readonly number[] {
    const hour = hourAt(ms);
    const late = hour < OPENING ? hour + 24 : hour;
    return CLOSING.map((close) => Math.min(Math.max(1 - (late - close) / LAST_LIGHTS, 0), 1));
}

export function bedtimeAt(ms: number): Bedtime {
    const hour = hourAt(ms);
    if (hour >= NOON) return { late: shareAt(TO_BED, hour), early: 0 };
    return { late: shareAt(TO_BED, hour + 24), early: shareAt(TO_RISE, hour) };
}

// Early risers are not picked from the late ones, so the two shares overlap by chance.
export const litShare = ({ late, early }: Bedtime): number => late + early - late * early;

interface Hours {
    readonly awake: { readonly value: Vector2 };
    readonly open: { readonly value: Vector3 };
}

export function keepHours({ awake, open }: Hours, ms: number): void {
    const { late, early } = bedtimeAt(ms);
    awake.value.set(late, early);
    open.value.fromArray([...openAt(ms)]);
}

// For a shader: whether one room or lamp is lit, by the HOURS it keeps, or from afar how many are.
export const LIGHT_HOURS = `
uniform vec2 awake;
uniform vec3 open;
float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 17.9))) * 24634.63); }
float roomLit(vec2 room) { return max(step(dice(room), awake.x), step(dice(room.yx + 5.3), awake.y)); }
float roomsLit() { return awake.x + awake.y - awake.x * awake.y; }
float lightsOn(int hours, vec2 cell, float detail) {
    if (hours == 0) return 1.;
    if (hours == 1) return mix(roomsLit(), roomLit(cell), detail);
    float left = hours == 2 ? open.x : hours == 3 ? open.y : open.z;
    return mix(left, step(dice(cell), left - .001), detail);
}`;
