import type { ResortMap } from '../map/types';
import { contains, extent, ring, segments, type Ring } from './outline';

type Spot = readonly [x: number, z: number];

const REACH = 10;
const STEP = 0.5;
const MOSTLY_CLEAR = 0.7;
const SAMPLED = Array.from({ length: 15 }, (_, i) => i * 3);

export const QUEUE_START = 0.95;
export const QUEUE_GROWTH = 0.021;
export const QUEUE_TURN = 0.21;

export function queueRing(slot: number): Spot {
    const radius = QUEUE_START + slot * QUEUE_GROWTH;
    return [Math.cos(slot * QUEUE_TURN) * radius, Math.sin(slot * QUEUE_TURN) * radius];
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

type Blocked = (x: number, z: number) => boolean;

interface Footprint {
    readonly outline: Ring;
    readonly holes: readonly Ring[];
}

function blockedNear(footprints: readonly Footprint[], map: ResortMap, [x, z]: Spot): Blocked {
    const reach = REACH + 3;
    const near = footprints.filter(({ outline }) => {
        const { x0, x1, z0, z1 } = extent(outline);
        return x0 < x + reach && x1 > x - reach && z0 < z + reach && z1 > z - reach;
    });
    const landmarks = Object.values(map.landmarks);
    return (px, pz) =>
        near.some(
            ({ outline, holes }) =>
                contains(outline, px, pz) && !holes.some((hole) => contains(hole, px, pz)),
        ) || landmarks.some(([lx, lz, w, d]) => Math.hypot((px - lx) / w, (pz - lz) / d) < 1);
}

// A queue moves to the nearest path with room for it when a building or mountain covers its ride.
export function queueSpots(map: ResortMap): ReadonlyMap<string, Spot> {
    const footprints = map.buildings.map(({ outline, holes = [] }) => ({
        outline: ring(outline),
        holes: holes.map(ring),
    }));
    const paths = pathSpots(map);
    return new Map(
        map.rides.map(({ id, x, z }) => {
            const blocked = blockedNear(footprints, map, [x, z]);
            const away = ([px, pz]: Spot) => Math.hypot(px - x, pz - z);
            const clear = ([px, pz]: Spot) =>
                SAMPLED.map(queueRing).filter(([dx, dz]) => !blocked(px + dx, pz + dz)).length /
                SAMPLED.length;
            const choices = paths
                .filter((spot) => away(spot) < REACH)
                .sort((a, b) => away(a) - away(b));
            const spots: readonly Spot[] = [[x, z], ...choices];
            const roomy = spots.find((spot) => clear(spot) >= MOSTLY_CLEAR);
            const best = () =>
                spots.reduce((most, spot) => (clear(spot) > clear(most) ? spot : most));
            return [id, roomy ?? best()];
        }),
    );
}
