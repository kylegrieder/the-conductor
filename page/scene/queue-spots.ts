import type { Flat, PropKind, ResortMap } from '../map/types';
import { dryLand } from './dry-land';
import { villageFootprints } from './fantasyland';
import { coveredGround } from './land-footprints';
import { circle, contains, extent, ring, segments, type Ring } from './outline';
import { PARADE_WAY } from './parade-route';
import { peopleMoverPylons } from './tomorrowland';

type Spot = readonly [x: number, z: number];

const REACH = 10;
const STEP = 0.5;
const MOSTLY_CLEAR = 0.5;
const COMFORTABLE = 2.6;
const TIGHT = 1.5;
// How far from its ride's spot a line may reach.
const FARTHEST = 12;
const SAMPLED = Array.from({ length: 15 }, (_, i) => i * 3);

// Far enough from the middle of a parade's way for its floats to pass.
export const OFF_PARADE = 0.4;
const onParadeWay = (x: number, z: number): boolean =>
    PARADE_WAY.some(([px, pz]) => Math.hypot(px - x, pz - z) < OFF_PARADE);

export const LONGEST_QUEUE = 90;

// Points at a widening distance all round a spot, to see how open the ground there is.
function aroundSpot(sample: number): Spot {
    const [radius, angle] = [0.95 + sample * 0.021, sample * 0.21];
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

type Free = (x: number, z: number) => boolean;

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
        ...[...villageFootprints(), ...coveredGround(map)].map((outline) => ({
            outline,
            holes: [],
        })),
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
        return (px, pz) => !blocked(px, pz) && dry(px, pz) && !onParadeWay(px, pz);
    };
}

const between = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A queue moves to the nearest free path when a building, a mountain or water covers its ride.
export function queueSpots(map: ResortMap): ReadonlyMap<string, Spot> {
    const blocked = blockedIn([...footprints(map), ...map.water.map(footprint)], map);
    const paths = pathSpots(map);
    const clear = ([x, z]: Spot) =>
        SAMPLED.map(aroundSpot).filter(([dx, dz]) => !blocked(x + dx, z + dz)).length /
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
