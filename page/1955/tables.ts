import { ConeGeometry, CylinderGeometry } from 'three';

import { around, type Pieces } from '../scene/pieces';

const WHITE = '#f4f1e6';

// Café tables under umbrellas, scattered round a point.
export function addTables(
    pieces: Pieces,
    [x, z]: readonly [number, number],
    count: number,
    shades: readonly string[],
    spread = 0.9,
): void {
    around(count, (angle, i) => {
        const reach = spread * (i % 2 ? 1 : 0.55);
        const put = pieces.group(x + Math.cos(angle) * reach, z + Math.sin(angle) * reach);
        put(new CylinderGeometry(0.006, 0.006, 0.26, 4), WHITE, [0, 0.13, 0]);
        put(new ConeGeometry(0.15, 0.06, 8), shades[i % shades.length] ?? WHITE, [0, 0.27, 0]);
        put(new CylinderGeometry(0.06, 0.06, 0.012, 8), WHITE, [0, 0.1, 0]);
    });
}
