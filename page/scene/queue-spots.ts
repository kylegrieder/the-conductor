import type { Flat, PropKind, ResortMap } from '../map/types';
import { adventurelandFootprints } from './adventureland';
import { dryLand } from './dry-land';
import { villageFootprints } from './fantasyland';
import { newOrleansFootprints } from './new-orleans';
import { circle, contains, extent, ring, segments, type Ring } from './outline';
import { peopleMoverPylons } from './tomorrowland';

type Spot = readonly [x: number, z: number];

const REACH = 10;
const STEP = 0.5;
const MOSTLY_CLEAR = 0.5;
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
const FARTHEST_SLOT = 420;
const FARTHEST = QUEUE_START + FARTHEST_SLOT * QUEUE_GROWTH;

type Free = (x: number, z: number) => boolean;

// Places in line, in order, leaving out those over water or inside something.
export function queueSlots(free: Free, [x, z]: Spot): readonly number[] {
    const standing = (slot: number) => {
        const [dx, dz] = queueRing(slot);
        return free(x + dx, z + dz);
    };
    const slots: number[] = [];
    // Everybody shuffles one place inward, so that place has to be free as well.
    let ahead = standing(-1);
    for (let slot = 0; slot < FARTHEST_SLOT && slots.length < LONGEST_QUEUE; slot++) {
        const here = standing(slot);
        if (here && ahead) slots.push(slot);
        ahead = here;
    }
    return slots;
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

interface Shape {
    readonly outline: Flat;
    readonly holes?: readonly Flat[];
}

interface Footprint {
    readonly outline: Ring;
    readonly holes: readonly Ring[];
    readonly box: ReturnType<typeof extent>;
}

function footprint({ outline, holes = [] }: Shape): Footprint {
    return { outline: ring(outline), holes: holes.map(ring), box: extent(ring(outline)) };
}

// Rides that are drawn as models no longer have a building outline to keep people out.
const RIDE_RADIUS: Readonly<Partial<Record<PropKind, number>>> = {
    swings: 1.4,
    zephyr: 1.4,
    carrousel: 1.2,
    astro: 1.2,
    autopia: 1,
    observatron: 0.7,
    // Reaches past the wall to its tall white fin.
    launchbay: 3.2,
};

function footprints(map: ResortMap): readonly Footprint[] {
    return [
        ...map.buildings,
        ...[...villageFootprints(), ...newOrleansFootprints(), ...adventurelandFootprints()].map(
            (outline) => ({ outline, holes: [] }),
        ),
        ...peopleMoverPylons(map).map(([x, z]) => ({ outline: circle(x, z, 0.16), holes: [] })),
        ...map.mesas.map(({ outline }) => ({ outline, holes: [] })),
        ...map.props.flatMap(({ kind, x, z }) => {
            const radius = RIDE_RADIUS[kind];
            return radius ? [{ outline: circle(x, z, radius), holes: [] }] : [];
        }),
    ].map(footprint);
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

// Where somebody in line at a spot can stand, which includes the bridges over the water.
export function standingRoom(map: ResortMap): (spot: Spot) => Free {
    const taken = footprints(map);
    const dry = dryLand(map);
    return ([x, z]) => {
        const near = taken.filter(
            ({ box: { x0, x1, z0, z1 } }) =>
                x0 < x + FARTHEST && x1 > x - FARTHEST && z0 < z + FARTHEST && z1 > z - FARTHEST,
        );
        const blocked = blockedIn(near, map);
        return (px, pz) => !blocked(px, pz) && dry(px, pz);
    };
}

const between = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A queue moves to the nearest free path when a building, a mountain or water covers its ride.
export function queueSpots(map: ResortMap): ReadonlyMap<string, Spot> {
    const blocked = blockedIn([...footprints(map), ...map.water.map(footprint)], map);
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
