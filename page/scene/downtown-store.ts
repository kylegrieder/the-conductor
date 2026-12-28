import { OctahedronGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox, addPipe } from './boxes';
import { alongWall, GLASS, type Spot } from './downtown-fronts';
import type { Pieces } from './pieces';
import { trellisCover } from './roof-units';
import { band } from './shapes';

const [PLUM, SAND, SLATE, GOLD] = ['#7a4350', '#d6b273', '#54708c', '#d99a3e'];

// The big store fills the lowest floors of the hotel's eastern wing, along these walls.
export const STORE_WALLS: readonly (readonly [from: Spot, to: Spot])[] = [
    [
        [-20.8, 4.7],
        [-23.4, 5.1],
    ],
    [
        [-19.2, 4.5],
        [-20.8, 4.7],
    ],
    [
        [-17.1, 4.2],
        [-19.2, 4.5],
    ],
];
export const STORE_DOORS: readonly (readonly [from: Spot, to: Spot])[] = [
    // Towards the parks
    [
        [-14.82, 4.11],
        [-15.4, 3.7],
    ],
    // Towards the rest of the street
    [
        [-23.35, 5.62],
        [-24.35, 6.3],
    ],
];

function addWindows(pieces: Pieces, from: Spot, to: Spot): void {
    const { put, half } = alongWall(pieces, from, to);
    addBox(put, SAND, [-half, half], [0, 0.62], [-0.03, 0.035]);
    addBox(put, PLUM, [-half, half], [0.6, 0.66], [-0.03, 0.16]);
    const bays = Math.max(2, Math.round((half * 2) / 0.55));
    for (let i = 0; i < bays; i++) {
        const x = -half + ((i + 0.5) * half * 2) / bays;
        addBox(put, '#e8c37a', [x - 0.19, x + 0.19], [0.05, 0.4], [0, 0.05]);
        addBox(put, i % 2 ? SLATE : PLUM, [x - 0.22, x + 0.22], [0.42, 0.46], [0, 0.17]);
    }
}

// Golden doors below a curved blue sign, between plum timbers that lean outwards.
function addDoors(pieces: Pieces, from: Spot, to: Spot): void {
    const { put, half } = alongWall(pieces, from, to);
    const wide = Math.min(half, 0.58);
    addBox(put, SAND, [-wide, wide], [0, 1.05], [-0.06, 0.05]);
    addBox(put, GLASS, [-wide * 0.62, wide * 0.62], [0.02, 0.5], [0, 0.065]);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) {
        addBox(put, GOLD, [x * wide - 0.015, x * wide + 0.015], [0.02, 0.5], [0, 0.08]);
    }
    addBox(put, GOLD, [-wide * 0.62, wide * 0.62], [0.3, 0.33], [0, 0.075]);
    const curve = (y: number, out: number) =>
        Array.from({ length: 9 }, (_, i) => {
            const share = i / 4 - 1;
            const arch = (1 - share * share) * 0.07;
            return [share * wide * 0.95, y + arch, 0.04 + out + arch * 1.6];
        });
    put(band(curve(0.56, 0), curve(0.8, 0.02)), SLATE, [0, 0, 0]);
    put(band(curve(0.8, 0.02), curve(0.8, -0.16)), '#8fb0c6', [0, 0, 0]);
    addBox(put, '#2f3b4a', [-wide * 0.72, wide * 0.72], [0.55, 0.79], [0.02, 0.165]);
    const turn = Math.atan2(from[1] - to[1], to[0] - from[0]);
    const board = { x: (from[0] + to[0]) / 2, z: (from[1] + to[1]) / 2, turn, out: 0.174 };
    // The narrower door has a smaller sign
    const size = wide / 0.58;
    addWords(pieces, board, 'WORLD OF', {
        ...{ gap: 0.075 * size, base: 0.69, height: 0.066 * size, colour: '#e8483a', glow: true },
    });
    addWords(pieces, board, 'DISNEY', {
        ...{ gap: 0.1 * size, base: 0.575, height: 0.088 * size, colour: '#d8a020', glow: true },
    });
    for (const side of [-1, 1]) {
        const [foot, tip] = [
            [side * wide * 0.8, 0.02, 0.05],
            [side * wide * 1.02, 0.98, 0.24],
        ] as const;
        addPipe(put, PLUM, [foot, tip], 0.035, 4);
    }
    const eave = (y: number, out: number) =>
        [-1.15, -0.5, 0, 0.5, 1.15].map((share) => [
            share * wide,
            y + Math.abs(share) * 0.08,
            out - Math.abs(share) * 0.03,
        ]);
    put(band(eave(0.95, 0.28), eave(1.08, -0.05)), '#46586b', [0, 0, 0]);
    for (let i = 0; i <= 12; i++) {
        const share = (i / 12 - 0.5) * 2.3;
        const [y, z] = [0.95 + Math.abs(share) * 0.08, 0.28 - Math.abs(share) * 0.03];
        const bulb = new OctahedronGeometry(0.016);
        put(bulb, '#ffdf9e', [share * wide, y, z], undefined, WALL.neon);
    }
    put(new SphereGeometry(0.07, 8, 6), GOLD, [0, 1.09, 0.05]);
}

export function addDisneyStore(pieces: Pieces): void {
    STORE_WALLS.forEach(([from, to]) => addWindows(pieces, from, to));
    STORE_DOORS.forEach(([from, to]) => addDoors(pieces, from, to));
}

// The awnings over the windows, and the eaves over the doors.
export const disneyStoreCovers = (): readonly Flat[] => [
    ...STORE_WALLS.flatMap((line) => trellisCover({ line, reach: 0.17 })),
    ...STORE_DOORS.flatMap((line) => trellisCover({ line, reach: 0.28 })),
];
