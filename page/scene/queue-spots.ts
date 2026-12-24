import type { Flat, PropKind, ResortMap } from '../map/types';
import { contains, extent, ring, segments, type Ring } from './outline';

type Spot = readonly [x: number, z: number];

const REACH = 10;
const STEP = 0.5;
const MOSTLY_CLEAR = 0.7;
const COMFORTABLE = 2.6;
const TIGHT = 1.5;
const SAMPLED = Array.from({ length: 15 }, (_, i) => i * 3);

export const QUEUE_START = 0.95;
export const QUEUE_GROWTH = 0.021;
export const QUEUE_TURN = 0.21;

export function queueRing(slot: number): Spot {
    const radius = QUEUE_START + slot * QUEUE_GROWTH;
    return [Math.cos(slot * QUEUE_TURN) * radius, Math.sin(slot * QUEUE_TURN) * radius];
}

export const LONGEST_QUEUE = 90;
// How far out along its spiral a queue may look for dry places.
const FARTHEST_SLOT = 170;

// Places in line, in order, leaving out those over water.
export function queueSlots(dry: (x: number, z: number) => boolean, [x, z]: Spot): number[] {
    const standing = (slot: number) => {
        const [dx, dz] = queueRing(slot);
        return dry(x + dx, z + dz);
    };
    return Array.from({ length: FARTHEST_SLOT }, (_, slot) => slot)
        .filter((slot) => standing(slot) && standing(slot - 1))
        .slice(0, LONGEST_QUEUE);
}

function pathSpots(map: ResortMap): readonly Spot[] {
    return map.paths.flatMap(segments).flatMap(([from, to]) => {
        const count = Math.ceil(from.distanceTo(to) / STEP);
        return Array.from({ length: count }, (_, i): Spot => {
            const { x, y } = from.clone().lerp(to, i / count);
            return [x, y];
        });
    });
}

interface Footprint {
    readonly outline: Ring;
    readonly holes: readonly Ring[];
    readonly box: ReturnType<typeof extent>;
}

// Rides that are drawn as models no longer have a building outline to keep people out.
const RIDE_RADIUS: Readonly<Partial<Record<PropKind, number>>> = {
    swings: 1.4,
    zephyr: 1.4,
    carrousel: 1.2,
};

function circle(x: number, z: number, radius: number): Flat {
    return Array.from({ length: 12 }, (_, i) => (i / 6) * Math.PI).flatMap((angle) => [
        x + Math.cos(angle) * radius,
        z + Math.sin(angle) * radius,
    ]);
}

function footprints(map: ResortMap): readonly Footprint[] {
    return [
        ...map.buildings,
        ...map.water,
        ...map.mesas.map(({ outline }) => ({ outline, holes: [] })),
        ...map.props.flatMap(({ kind, x, z }) => {
            const radius = RIDE_RADIUS[kind];
            return radius ? [{ outline: circle(x, z, radius), holes: [] }] : [];
        }),
    ].map(({ outline, holes = [] }) => ({
        outline: ring(outline),
        holes: holes.map(ring),
        box: extent(ring(outline)),
    }));
}

function blockedIn(taken: readonly Footprint[], map: ResortMap): (x: number, z: number) => boolean {
    const landmarks = Object.values(map.landmarks);
    return (x, z) =>
        taken.some(
            ({ outline, holes, box: { x0, x1, z0, z1 } }) =>
                x > x0 &&
                x < x1 &&
                z > z0 &&
                z < z1 &&
                contains(outline, x, z) &&
                !holes.some((hole) => contains(hole, x, z)),
        ) || landmarks.some(([lx, lz, w, d]) => Math.hypot((x - lx) / w, (z - lz) / d) < 1);
}

const between = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A queue moves to the nearest free path when a building, a mountain or water covers its ride.
export function queueSpots(map: ResortMap): ReadonlyMap<string, Spot> {
    const blocked = blockedIn(footprints(map), map);
    const paths = pathSpots(map);
    const clear = ([x, z]: Spot) =>
        SAMPLED.map(queueRing).filter(([dx, dz]) => !blocked(x + dx, z + dz)).length /
        SAMPLED.length;
    const clearest = (choices: readonly Spot[], ride: Spot) =>
        choices.reduce((most, spot) => (clear(spot) > clear(most) ? spot : most), ride);
    const spots = new Map<string, Spot>();
    const covered = map.rides.filter(({ id, x, z }) => {
        const open = clear([x, z]) >= MOSTLY_CLEAR;
        if (open) spots.set(id, [x, z]);
        return !open;
    });
    for (const { id, x, z } of covered) {
        const free = (gap: number) => (spot: Spot) =>
            [...spots.values()].every((taken) => between(spot, taken) >= gap);
        const near = paths
            .filter((spot) => between(spot, [x, z]) < REACH)
            .sort((a, b) => between(a, [x, z]) - between(b, [x, z]));
        const apart = near.filter(free(COMFORTABLE));
        const roomy = apart.find((spot) => clear(spot) >= MOSTLY_CLEAR);
        spots.set(id, roomy ?? clearest(near.filter(free(TIGHT)), [x, z]));
    }
    return spots;
}
