import { ConeGeometry, CylinderGeometry } from 'three';

import type { Pieces } from '../scene/pieces';

const WHITE = '#f4f1e6';

type Place = readonly [x: number, z: number];
export const tableSpots = ([x, z]: Place, count: number, spread: number): readonly Place[] =>
    Array.from({ length: count }, (_, i) => {
        const [angle, reach] = [(i / count) * Math.PI * 2, spread * (i % 2 ? 1 : 0.55)];
        return [x + Math.cos(angle) * reach, z + Math.sin(angle) * reach];
    });

// Café tables under umbrellas, scattered round a point.
export function addTables(
    pieces: Pieces,
    at: Place,
    count: number,
    shades: readonly string[],
    spread = 0.9,
): void {
    tableSpots(at, count, spread).forEach((spot, i) => {
        const put = pieces.group(...spot);
        put(new CylinderGeometry(0.006, 0.006, 0.26, 4), WHITE, [0, 0.13, 0]);
        put(new ConeGeometry(0.15, 0.06, 8), shades[i % shades.length] ?? WHITE, [0, 0.27, 0]);
        put(new CylinderGeometry(0.06, 0.06, 0.012, 8), WHITE, [0, 0.1, 0]);
    });
}
