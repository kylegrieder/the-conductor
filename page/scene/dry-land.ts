import type { Flat, ResortMap } from '../map/types';
import { contains, extent, ring } from './outline';
import { raisedAt } from './raised-ways';

type Place = readonly [x: number, z: number];
type Box = ReturnType<typeof extent>;
interface Shape {
    readonly box: Box;
    over(x: number, z: number): boolean;
}

function shapeOf({ outline, holes = [] }: { outline: Flat; holes?: readonly Flat[] }): Shape {
    const corners = ring(outline);
    const islands = holes.map(ring);
    const box = extent(corners);
    const { x0, x1, z0, z1 } = box;
    const over = (x: number, z: number) =>
        x > x0 &&
        x < x1 &&
        z > z0 &&
        z < z1 &&
        contains(corners, x, z) &&
        !islands.some((island) => contains(island, x, z));
    return { box, over };
}

const isDry = (water: readonly Shape[], bridges: readonly Shape[], x: number, z: number) =>
    !water.some(({ over }) => over(x, z)) || bridges.some(({ over }) => over(x, z));

// Whether somebody could stand here: on the ground, or on a bridge over the water.
export function dryLand(map: ResortMap): (x: number, z: number) => boolean {
    const [water, bridges] = [map.water.map(shapeOf), map.bridges.map(shapeOf)];
    return (x, z) => isDry(water, bridges, x, z);
}

// Whether a straight walk stays dry, which most do because no water is anywhere near.
export function dryWalks(map: ResortMap): (from: Place, to: Place) => boolean {
    const [lakes, crossings] = [map.water.map(shapeOf), map.bridges.map(shapeOf)];
    return (from, to) => {
        const [x0, x1] = [Math.min(from[0], to[0]), Math.max(from[0], to[0])];
        const [z0, z1] = [Math.min(from[1], to[1]), Math.max(from[1], to[1])];
        const near = ({ box }: Shape) => box.x1 > x0 && box.x0 < x1 && box.z1 > z0 && box.z0 < z1;
        const water = lakes.filter(near);
        if (water.length === 0) return true;
        const bridges = crossings.filter(near);
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const steps = Math.max(40, Math.ceil(Math.hypot(dx, dz) / 0.04));
        for (let i = 0; i <= steps; i++) {
            const [x, z] = [from[0] + (dx * i) / steps, from[1] + (dz * i) / steps];
            if (!isDry(water, bridges, x, z) && raisedAt(x, z) <= 0) return false;
        }
        return true;
    };
}
