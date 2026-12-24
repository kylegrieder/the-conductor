import type { Flat, ResortMap } from '../map/types';
import { contains, extent, ring } from './outline';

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
