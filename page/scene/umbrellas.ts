import { ConeGeometry, CylinderGeometry } from 'three';

import type { Put } from './pieces';

export type Canopy = 'plain' | 'peaked' | 'striped';

// The brown cloth over San Fransokyo's tables.
export const UMBRELLA_BROWN = '#5c483c';

// Rings of cloth from the rim to the tip, as the share of the way in and of the way up.
const CLOTH: Readonly<Record<Exclude<Canopy, 'plain'>, readonly (readonly [number, number])[]>> = {
    peaked: [
        [1, 0],
        [0.32, 0.36],
        [0.02, 1],
    ],
    striped: [
        [1, 0],
        [0.72, 0.28],
        [0.4, 0.6],
        [0.02, 1],
    ],
};

// An umbrella that sweeps up to a point, or one with a lighter band round its middle.
export function addShapedUmbrella(
    put: Put,
    [x, z]: readonly [number, number],
    kind: Exclude<Canopy, 'plain'>,
    colour: string,
    size: number,
): void {
    const [low, tall] = [0.27, kind === 'peaked' ? 0.15 : 0.09];
    const pole = low + tall;
    put(new CylinderGeometry(0.009, 0.009, pole, 3, 1, true), '#6b5a48', [x, pole / 2, z]);
    CLOTH[kind].slice(1).forEach(([top, high], i) => {
        const [foot, from] = CLOTH[kind][i] ?? [1, 0];
        const ring = new CylinderGeometry(
            size * top,
            size * foot,
            (high - from) * tall,
            8,
            1,
            true,
        );
        put(ring, i === 1 && kind === 'striped' ? '#7d6657' : colour, [
            x,
            low + ((high + from) / 2) * tall,
            z,
        ]);
    });
    put(new ConeGeometry(0.07, 0.015, 7, 1, true), '#8a7a66', [x, 0.09, z]);
}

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
