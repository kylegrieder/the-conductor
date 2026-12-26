import { BoxGeometry, ConeGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { canoe } from './river-boats';
import { addBoulder, addButte, type RockPaint } from './rock-shapes';
import { wedge } from './shapes';
import { addTimber } from './timber';

const BANK: RockPaint = { side: '#c4ae92', ledge: '#d8c6ab', shade: '#8e7a64' };
const TIPIS = [
    [-20.42, -48.46, 0.9],
    [-21.02, -48.2, 0.95],
    [-21.12, -48.66, 1],
    [-21.72, -48.42, 1],
    [-21.5, -47.92, 0.85],
    [-20.6, -47.98, 0.9],
] as const;
export const CABIN = { x: -22.85, z: -50.34, turn: 0.1 } as const;

function addTipi(pieces: Pieces, [x, z, size]: (typeof TIPIS)[number], i: number): void {
    const put = pieces.group(x, z, size, { turn: i * 0.7 });
    put(new ConeGeometry(0.21, 0.52, 9), i % 2 ? '#c9b08a' : '#d6c09c', [0, 0.26, 0]);
    put(new ConeGeometry(0.055, 0.2, 3), '#3a2f26', [0, 0.1, 0.15]);
    around(4, (angle) => {
        const [dx, dz] = [Math.sin(angle), Math.cos(angle)];
        addTimber(
            put,
            '#5a4634',
            [dx * 0.02, 0.46, dz * 0.02],
            [dx * 0.07, 0.66, dz * 0.07],
            0.012,
        );
    });
}

function addElk(put: Put, x: number, z: number): void {
    put(new BoxGeometry(0.06, 0.08, 0.17), '#7a5a40', [x, 0.17, z]);
    put(new BoxGeometry(0.035, 0.1, 0.05), '#5c4230', [x, 0.25, z + 0.09]);
    for (const side of [-0.02, 0.02]) {
        for (const along of [-0.06, 0.06]) {
            put(new BoxGeometry(0.014, 0.14, 0.014), '#5c4230', [x + side, 0.07, z + along]);
        }
        addTimber(put, '#c9b793', [x, 0.3, z + 0.09], [x + side * 4, 0.4, z + 0.07], 0.01);
    }
}

// Boulders in terraces along the water: where, how wide and deep, and how high.
const TERRACES = [
    [-33.35, -48.7, 0.5, 0.5, 0.34],
    [-32.75, -49.65, 0.55, 0.45, 0.42],
    [-32, -50.35, 0.55, 0.45, 0.34],
    [-31.15, -51.1, 0.5, 0.45, 0.46],
    [-30.35, -51.75, 0.5, 0.4, 0.4],
    [-29.4, -52.25, 0.55, 0.3, 0.36],
    [-25.15, -52, 0.36, 0.4, 0.38],
    [-24.6, -51.35, 0.4, 0.5, 0.44],
    [-24.05, -50.55, 0.45, 0.5, 0.36],
    [-23.5, -49.75, 0.45, 0.5, 0.42],
    [-22.85, -49.1, 0.45, 0.4, 0.3],
] as const;
// Low boulders beside the Big Thunder Trail, clear of the railroad's trestle over it.
const TRAILSIDE = [
    [-18.88, -48.78, 0.15],
    [-18.82, -49.12, 0.12],
    [-19, -49.45, 0.16],
    [-19.3, -49.85, 0.17],
    [-19.2, -51.02, 0.13],
] as const;
// The falls, each with the way its water faces.
export const FALLS = [
    { x: -26.75, z: -53.88, turn: 0.15, tall: 0.46, wide: 0.5 },
    { x: -31.55, z: -50.5, turn: 0.75, tall: 0.34, wide: 0.24 },
    { x: -24.42, z: -51.05, turn: -0.95, tall: 0.32, wide: 0.22 },
] as const;

function addFalls(pieces: Pieces): void {
    for (const { x, z, turn, tall, wide } of FALLS) {
        const put = pieces.group(x, z, 1, { turn });
        for (const side of [-1, 1]) {
            addButte(put, [side * wide * 0.8, -0.06], [wide * 0.8, 0.3], [0, tall * 1.15], BANK);
        }
        put(new BoxGeometry(wide * 1.3, tall, 0.12), BANK.shade, [0, tall / 2, -0.06]);
        put(new BoxGeometry(wide, tall, 0.04), '#e4ecee', [0, tall / 2 + 0.01, 0.02]);
        put(new BoxGeometry(wide * 1.2, 0.03, 0.16), '#dfe9ea', [0, 0.045, 0.1]);
    }
}

export function addNorthBank(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    TIPIS.forEach((tipi, i) => addTipi(pieces, tipi, i));
    for (const [x, z, turn] of [
        [-22.05, -48.02, 0.5],
        [-21.95, -47.62, 0.9],
    ] as const) {
        canoe(pieces.group(x, z, 0.5, { turn }), '#a87a50');
    }
    const cabin = pieces.group(CABIN.x, CABIN.z, 1, { turn: CABIN.turn, base: 0.3 });
    cabin(new BoxGeometry(0.5, 0.3, 0.36), '#7a5a40', [0, 0.1, 0], undefined, WALL.logs);
    cabin(wedge(0.46, 0.2, 0.6).rotateY(Math.PI / 2), '#857866', [0, 0.25, 0]);
    for (const [x, z, wide, deep, tall] of TERRACES) {
        addButte(put, [x, z], [wide, deep], [-0.02, tall], BANK);
        addBoulder(put, [x + 0.24, z + 0.2], 0.13, BANK);
    }
    for (const [x, z, size] of TRAILSIDE) addBoulder(put, [x, z], size, BANK);
    addFalls(pieces);
    addElk(put, -23.35, -43.7);
    addElk(put, -23.05, -43.4);
}

export function northBankFootprints(): readonly Flat[] {
    return [
        ...TIPIS.map(([x, z, size]) => circle(x, z, 0.21 * size)),
        ...TERRACES.map(([x, z, wide, deep]) => circle(x, z, Math.max(wide, deep) * 0.5)),
        ...TRAILSIDE.map(([x, z, size]) => circle(x, z, size)),
        placed(CABIN, [
            [-0.27, -0.2],
            [0.27, -0.2],
            [0.27, 0.2],
            [-0.27, 0.2],
        ]),
    ];
}
