import type { Vector2 } from 'three';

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

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});

export function bedtimeAt(ms: number): Bedtime {
    const [hours = 0, minutes = 0] = clock.format(ms).split(':').map(Number);
    const hour = hours + (minutes + (ms % 60_000) / 60_000) / 60;
    if (hour >= NOON) return { late: shareAt(TO_BED, hour), early: 0 };
    return { late: shareAt(TO_BED, hour + 24), early: shareAt(TO_RISE, hour) };
}

// Early risers are not picked from the late ones, so the two shares overlap by chance.
export const litShare = ({ late, early }: Bedtime): number => late + early - late * early;

export function keepBedtime(awake: Vector2, ms: number): void {
    const { late, early } = bedtimeAt(ms);
    awake.set(late, early);
}

// For a shader with the uniform vec2 `awake`: whether one room is lit, and how many of them are.
export const BEDTIME = `
uniform vec2 awake;
float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 17.9))) * 24634.63); }
float roomLit(vec2 room) { return max(step(dice(room), awake.x), step(dice(room.yx + 5.3), awake.y)); }
float roomsLit() { return awake.x + awake.y - awake.x * awake.y; }`;
