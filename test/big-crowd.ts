import { walkers } from '../page/scene/crowd-plan';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

// Guests share their trips, so only a crowd this large shows how busy a small place usually is.
const DRAWN = 28_000;
export const bigCrowd = walkers(RESORT, createRandom(3), DRAWN);
const middles = bigCrowd.map(
    ({ from, to }) => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const,
);

// How many of 22,300 guests are in a place, less the half that chance can take from a small one.
export function usuallyIn(west: number, east: number, north: number, south: number): number {
    const inside = middles.filter(([x, z]) => x > west && x < east && z > north && z < south);
    return (inside.length * 22_300) / DRAWN / 0.5;
}
