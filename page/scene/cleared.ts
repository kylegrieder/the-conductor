import type { ResortMap } from '../map/types';
import { contains, extent, ring } from './outline';

// Says of a spot whether what stands there today stands on this map too.
export function standingOn({ cleared }: ResortMap): (x: number, z: number) => boolean {
    if (!cleared) return () => true;
    const areas = cleared.map((outline) => ({
        corners: ring(outline),
        box: extent(ring(outline)),
    }));
    return (x, z) =>
        !areas.some(
            ({ corners, box: { x0, x1, z0, z1 } }) =>
                x > x0 && x < x1 && z > z0 && z < z1 && contains(corners, x, z),
        );
}
