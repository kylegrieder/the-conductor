import type { Flat, ResortMap } from '../map/types';
import { contains, extent, ring } from './outline';
import { raisedAt } from './raised-ways';

// Whether somebody could stand here: on the ground, or on a bridge over the water.
export function dryLand(map: ResortMap): (x: number, z: number) => boolean {
    const shape = ({ outline, holes = [] }: { outline: Flat; holes?: readonly Flat[] }) => {
        const corners = ring(outline);
        const islands = holes.map(ring);
        const { x0, x1, z0, z1 } = extent(corners);
        return (x: number, z: number) =>
            x > x0 &&
            x < x1 &&
            z > z0 &&
            z < z1 &&
            contains(corners, x, z) &&
            !islands.some((island) => contains(island, x, z));
    };
    const [water, bridges] = [map.water.map(shape), map.bridges.map(shape)];
    return (x, z) => !water.some((over) => over(x, z)) || bridges.some((over) => over(x, z));
}

type Place = readonly [x: number, z: number];

// Whether a straight walk stays dry, which most do because no water is anywhere near.
export function dryWalks(map: ResortMap): (from: Place, to: Place) => boolean {
    const dry = dryLand(map);
    const lakes = map.water.map(({ outline }) => extent(ring(outline)));
    return (from, to) => {
        const [x0, x1] = [Math.min(from[0], to[0]), Math.max(from[0], to[0])];
        const [z0, z1] = [Math.min(from[1], to[1]), Math.max(from[1], to[1])];
        const near = lakes.some(
            (lake) => lake.x1 > x0 && lake.x0 < x1 && lake.z1 > z0 && lake.z0 < z1,
        );
        if (!near) return true;
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const steps = Math.max(40, Math.ceil(Math.hypot(dx, dz) / 0.04));
        return Array.from({ length: steps + 1 }, (_, i) => i / steps).every((t) => {
            const [x, z] = [from[0] + dx * t, from[1] + dz * t];
            return dry(x, z) || raisedAt(x, z) > 0;
        });
    };
}
