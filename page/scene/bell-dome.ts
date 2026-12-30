import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three';

import { addBox } from './boxes';
import type { Put } from './pieces';

type Profile = readonly (readonly [radius: number, up: number])[];

const [BERRY, GILT, TRIM, DARK] = ['#b5344f', '#c9a24a', '#f4f1ea', '#39474a'];

const BELL: Profile = [
    [0.235, 0],
    [0.253, 0.05],
    [0.246, 0.11],
    [0.2, 0.2],
    [0.14, 0.3],
    [0.1, 0.38],
    [0.085, 0.44],
];
const ONION: Profile = [
    [0.07, 0],
    [0.102, 0.04],
    [0.096, 0.09],
    [0.052, 0.14],
    [0.022, 0.18],
    [0.006, 0.23],
];

type At = readonly [x: number, y: number, z: number];

function turned(put: Put, profile: Profile, [x, y, z]: At, size: number): void {
    const line = profile.map(([radius, up]) => new Vector2(radius * size, up * size));
    put(new LatheGeometry(line, 10), BERRY, [x, y, z]);
}

// A raspberry onion with a gilt ball on its tip.
export function addOnion(put: Put, [x, y, z]: At, size = 1): void {
    put(new CylinderGeometry(0.075 * size, 0.08 * size, 0.022 * size, 8), GILT, [x, y, z]);
    turned(put, ONION, [x, y, z], size);
    put(new SphereGeometry(0.02 * size, 6, 4), GILT, [x, y + 0.235 * size, z]);
}

export function addPennant(put: Put, [x, y, z]: At, colour: string): void {
    put(new CylinderGeometry(0.005, 0.005, 0.18, 4, 1, true), GILT, [x, y + 0.09, z]);
    addBox(put, colour, [x, x + 0.1], [y + 0.12, y + 0.175], [z - 0.003, z + 0.003]);
}

// A bell that sweeps up to a little open lantern, with an onion on top of that.
export function addBell(put: Put, [x, y, z]: At): void {
    turned(put, BELL, [x, y, z], 1);
    put(new CylinderGeometry(0.055, 0.055, 0.12, 8, 1, true), DARK, [x, y + 0.5, z]);
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const [px, pz] = [x + Math.cos(angle) * 0.072, z + Math.sin(angle) * 0.072];
        addBox(put, TRIM, [px - 0.009, px + 0.009], [y + 0.44, y + 0.56], [pz - 0.009, pz + 0.009]);
    }
    for (const up of [0.445, 0.562])
        put(new CylinderGeometry(0.092, 0.088, 0.024, 8), TRIM, [x, y + up, z]);
    addOnion(put, [x, y + 0.58, z]);
}
