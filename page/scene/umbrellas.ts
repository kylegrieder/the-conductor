import { ConeGeometry, CylinderGeometry } from 'three';

import type { Put } from './pieces';

export function addUmbrella(put: Put, x: number, z: number, colour: string, size = 0.17): void {
    put(new CylinderGeometry(0.008, 0.008, 0.3, 4), '#6b5a48', [x, 0.15, z]);
    put(new ConeGeometry(size, 0.08, 8), colour, [x, 0.31, z]);
    put(new CylinderGeometry(0.07, 0.07, 0.015, 7), '#8a7a66', [x, 0.09, z]);
}
