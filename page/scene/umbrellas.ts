import { ConeGeometry, CylinderGeometry } from 'three';

import type { Put } from './pieces';

export function addUmbrella(
    put: Put,
    x: number,
    z: number,
    colour: string,
    size = 0.17,
    high = 0.31,
    tabled = true,
): void {
    put(new CylinderGeometry(0.009, 0.009, high, 3, 1, true), '#6b5a48', [x, high / 2, z]);
    put(new ConeGeometry(size, 0.08, 8), colour, [x, high, z]);
    if (tabled) put(new ConeGeometry(0.07, 0.015, 7, 1, true), '#8a7a66', [x, 0.09, z]);
}
