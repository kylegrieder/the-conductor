import { CylinderGeometry } from 'three';

import { addBox } from '../scene/boxes';
import type { Pieces, Put } from '../scene/pieces';
import { addFarm } from './farm';
import { addLimoFront } from './limo';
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

// Big Thunder Ranch: a barn and a cabin.
export function addRanch2001(pieces: Pieces): void {
    const put = pieces.group(RANCH.x, RANCH.z);
    addBox(put, '#8a4a33', [-0.8, 0.8], [0, 0.55], [-0.6, 0.6]);
    put(slopes(1.8, 0.45, 1.4, 0.3), '#5c5248', [0, 0.55, 0]);
    addBox(put, '#7a5b40', [1.7, 2.6], [0, 0.38], [-0.4, 0.4]);
    put(slopes(1.1, 0.26, 1, 0.1), '#4f463d', [2.15, 0.38, 0]);
}

export function addBacklot2001(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addSky(put);
    addBugTheater(put);
    addFarm(pieces);
    addLimoFront(pieces);
}
