import { SAMPLES, STEP_MS, type ParkSnapshot } from './contract';
import { isWait } from './ride-rows';

const HOUR_MS = 3_600_000;
// Guests leave after midnight on the busiest days, and nobody has arrived by this hour.
const DAY_BEGINS = 4;

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});

function clockParts(at: number): { readonly day: number; readonly hour: number } {
    const parts = clock.formatToParts(at);
    const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value ?? 0);
    return { day: part('day'), hour: part('hour') + part('minute') / 60 };
}

const dayOf = (at: number): number => clockParts(at - DAY_BEGINS * HOUR_MS).day;

// How a day fills the lots by hour, which is a guess because nobody publishes a count.
const FILLING = [
    [0, 0.4],
    [1, 0.12],
    [2, 0.04],
    [6, 0.04],
    [7, 0.12],
    [8, 0.35],
    [9, 0.55],
    [10, 0.75],
    [12, 0.95],
    [14, 1],
    [17, 1],
    [20, 0.85],
    [22, 0.62],
    [24, 0.4],
] as const;

function fillingAt(at: number): number {
    const { hour } = clockParts(at);
    const next = FILLING.findIndex(([from]) => from > hour);
    const [from, to] = [FILLING[next - 1], FILLING[next]];
    if (!from || !to) return 0;
    return from[1] + ((to[1] - from[1]) * (hour - from[0])) / (to[0] - from[0]);
}

// The longest average wait that a full resort needs, and the share taken on the emptiest day.
const FULL_WAIT = 32;
const QUIET = 0.25;
const FULLEST = 0.97;

const measured = new WeakMap<ParkSnapshot, Map<number, number | undefined>>();

// The average of every wait of one day, seen or still forecast, as nobody publishes attendance.
function averageOf({ end, rides, forecast }: ParkSnapshot, day: number): number | undefined {
    const today = new Map<number, boolean>();
    const isToday = (at: number): boolean => {
        const known = today.get(at) ?? dayOf(at) === day;
        today.set(at, known);
        return known;
    };
    const seen = rides.flatMap(({ series }) =>
        series.filter((sample, i) => isWait(sample) && isToday(end - (SAMPLES - 1 - i) * STEP_MS)),
    );
    const perHour = HOUR_MS / STEP_MS;
    const ahead = forecast.flatMap(({ points }) =>
        points.filter(({ at }) => at > end && isToday(at)).map(({ wait }) => wait),
    );
    // A forecast has one point an hour, which counts for as much as an hour of samples.
    const count = seen.length + ahead.length * perHour;
    const total = (list: readonly number[]) => list.reduce((sum, wait) => sum + wait, 0);
    return count ? (total(seen) + total(ahead) * perHour) / count : undefined;
}

// How busy a whole day is from 0 to 1, or 0 if nothing is known about it.
export function dayLevel(snapshot: ParkSnapshot, at: number): number {
    const days = measured.get(snapshot) ?? new Map<number, number | undefined>();
    measured.set(snapshot, days);
    const day = dayOf(at);
    if (!days.has(day)) days.set(day, averageOf(snapshot, day));
    const average = days.get(day);
    if (average === undefined) return 0;
    return Math.min(QUIET + ((1 - QUIET) * average) / FULL_WAIT, 1);
}

export const parkedAt = (snapshot: ParkSnapshot | undefined, at: number): number =>
    snapshot ? Math.min(dayLevel(snapshot, at) * fillingAt(at), FULLEST) : 0;
