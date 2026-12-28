import type { Flat } from '../map/types';
import { contains, extent, points } from './outline';

// Rows of bays, two deep, that run from west to east with a lane between them.
export const BAY = { wide: 0.27, long: 0.5, rows: 1.7 } as const;
const EDGE = 0.3;

// The north-western corner of each pair of bays, which lie nose to nose.
export function bayPairs(outline: Flat): readonly (readonly [x: number, z: number])[] {
    const corners = points(outline);
    const { x0, x1, z0, z1 } = extent(corners);
    const along = Math.max(Math.floor((x1 - x0 - 2 * EDGE) / BAY.wide), 0);
    const down = Math.max(Math.ceil((z1 - z0 - 2 * EDGE - 2 * BAY.long) / BAY.rows), 0);
    return Array.from({ length: down }, (_, row) => z0 + EDGE + row * BAY.rows).flatMap((z) =>
        Array.from({ length: along }, (_, i) => [x0 + EDGE + i * BAY.wide, z] as const).filter(
            ([x]) =>
                [x, x + BAY.wide].every((side) =>
                    [z, z + BAY.long, z + 2 * BAY.long].every((end) =>
                        contains(corners, side, end),
                    ),
                ),
        ),
    );
}
