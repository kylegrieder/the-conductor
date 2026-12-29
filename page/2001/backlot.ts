import { ConeGeometry, CylinderGeometry } from 'three';

import { WALL } from '../scene/architecture';
import { addBox } from '../scene/boxes';
import type { Pieces, Put } from '../scene/pieces';
import { addTimber } from '../scene/timber';
import { RANCH } from './solid';
import { slopes } from '../scene/storefronts';

// The painted sky at the end of the boulevard, on the wall of the theater.
function addSky(put: Put): void {
    addBox(put, '#8fbfe0', [16.9, 17], [0, 1.9], [12.4, 15.6]);
}

// "It's Tough to be a Bug!" lay under a low hill, with the backlot's stages north of it.
function addBugTheater(put: Put): void {
    put(new CylinderGeometry(1.5, 2.3, 0.6, 20), '#6f8a4a', [15.4, 0.3, 22.2]);
    put(new CylinderGeometry(1.1, 1.5, 0.3, 20), '#7d9a52', [15.4, 0.75, 22.2]);
    addBox(put, '#a98a5e', [12.9, 13.4], [0, 0.4], [21.7, 22.7]);
}

const CROPS = ['#5f8f3c', '#87a245', '#c9a53c', '#4d7a3a', '#a4b45a'] as const;

// Bountiful Valley Farm, with its barn, its silo and rows of real crops.
function addFarm(put: Put): void {
    addBox(put, '#a8432f', [4.2, 5.7], [0, 0.55], [20.8, 21.9]);
    put(slopes(1.7, 0.42, 1.25, 0.25), '#6e6a63', [4.95, 0.55, 21.35]);
    put(new CylinderGeometry(0.24, 0.24, 1, 14), '#c8c6bb', [6.2, 0.5, 21.4]);
    put(new ConeGeometry(0.26, 0.2, 14), '#8f9497', [6.2, 1.1, 21.4]);
    for (let row = 0; row < 14; row++) {
        const x = 5.7 + row * 0.39;
        const crop = CROPS[row % CROPS.length] ?? '#5f8f3c';
        addBox(put, '#6b4c33', [x - 0.03, x + 0.27], [0, 0.05], [24.15, 25.45]);
        addBox(put, crop, [x, x + 0.24], [0, 0.13], [24.2, 25.4]);
    }
    addBox(put, '#e0c26e', [8.4, 10], [0, 0.4], [21, 21.8], WALL.glass);
    addBox(put, '#4f7f46', [8.3, 10.1], [0.4, 0.46], [20.9, 21.9]);
}

// Big Thunder Ranch: a barn, a cabin and pens for the goats.
export function addRanch2001(pieces: Pieces): void {
    const put = pieces.group(RANCH.x, RANCH.z);
    addBox(put, '#8a4a33', [-0.8, 0.8], [0, 0.55], [-0.6, 0.6]);
    put(slopes(1.8, 0.45, 1.4, 0.3), '#5c5248', [0, 0.55, 0]);
    addBox(put, '#7a5b40', [1.7, 2.6], [0, 0.38], [-0.4, 0.4]);
    put(slopes(1.1, 0.26, 1, 0.1), '#4f463d', [2.15, 0.38, 0]);
    const pen = [
        [-2.6, -0.8],
        [-1.1, -0.8],
        [-1.1, 0.8],
        [-2.6, 0.8],
    ] as const;
    pen.forEach(([x, z], i) => {
        const [nx, nz] = pen[(i + 1) % pen.length] ?? [x, z];
        for (const y of [0.07, 0.14]) addTimber(put, '#7a5b40', [x, y, z], [nx, y, nz], 0.02);
    });
}

export function addBacklot2001(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addSky(put);
    addBugTheater(put);
    addFarm(put);
}
