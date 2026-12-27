import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox } from './boxes';
import type { Pieces, Put } from './pieces';
import { addParasol, addSlideTower } from './pool-deck';
import { prism, slopes } from './shapes';
import { addTimber } from './timber';

const TAN = '#d8a873';
const CREAM = '#ead9bb';
const WALL = '#e3e9ee';
const GLASS = '#3d4249';
const DECK = 0.95;

interface Slab {
    readonly x: number;
    readonly z: number;
    readonly depth: number;
    readonly length: number;
    readonly stripe: string;
}
export const PLACE_TOWER = { height: 6.1, floors: 15 } as const;
// The two halves stand a little out of line with each other.
export const PLACE_SLABS: readonly Slab[] = [
    { x: -50.2, z: 29.1, depth: 2.6, length: 4.9, stripe: '#e2b33a' },
    { x: -51.75, z: 34.3, depth: 2.3, length: 5.5, stripe: '#c8503c' },
];
const FLARE = { from: 0.8, out: 0.3 } as const;

// Ribs run up between the rooms and lean out to carry the top floors.
function addRibs(put: Put, { depth, length }: Slab): void {
    const bays = Math.round(length / 0.78);
    const [bend, top] = [PLACE_TOWER.height * FLARE.from, PLACE_TOWER.height];
    for (let i = 0; i <= bays; i++) {
        const along = -length / 2 + 0.14 + (i / bays) * (length - 0.28);
        for (const side of [-1, 1]) {
            const face = (side * depth) / 2;
            const edge = side * (depth / 2 + FLARE.out);
            const [low, high] = [
                Math.min(face, face + side * 0.08),
                Math.max(face, face + side * 0.08),
            ];
            addBox(put, TAN, [low, high], [DECK, bend], [along - 0.045, along + 0.045]);
            addTimber(put, TAN, [face, bend - 0.04, along], [edge, bend + 0.42, along], 0.09, 0.13);
            const [inner, outer] = [Math.min(face, edge), Math.max(face, edge)];
            addBox(put, TAN, [inner, outer], [bend + 0.4, top], [along - 0.045, along + 0.045]);
        }
    }
}

function addSlab(pieces: Pieces, slab: Slab): void {
    const { x, z, depth, length, stripe } = slab;
    const put = pieces.group(x, z);
    const { height, floors } = PLACE_TOWER;
    const [half, face] = [length / 2, depth / 2];
    addBox(put, GLASS, [-face + 0.05, face - 0.05], [0, height], [-half + 0.1, half - 0.1], {
        // Two rooms stand between each pair of ribs.
        bay: (length - 0.28) / Math.round(length / 0.78) / 2,
        storey: height / floors,
    });
    for (let floor = 2; floor < floors; floor++) {
        const up = (floor / floors) * height;
        const out = up > height * FLARE.from + 0.42 ? FLARE.out - 0.03 : 0;
        const reach = face + out;
        addBox(put, CREAM, [-reach, reach], [up - 0.06, up + 0.09], [-half + 0.1, half - 0.1]);
    }
    // The shops and dining rooms at the foot
    addBox(put, CREAM, [-face - 0.04, face + 0.04], [0, DECK - 0.05], [-half + 0.1, half - 0.1], 7);
    addRibs(put, slab);
    const corners = (reach: number, end: number) =>
        [
            [-reach + 0.3, end],
            [reach - 0.3, end],
            [reach, end * 0.955],
            [reach, end * 0.94],
            [-reach, end * 0.94],
            [-reach, end * 0.955],
        ] as const;
    // Blank end walls with rounded corners, one of them with a stripe of colour
    for (const side of [-1, 1])
        put(prism(corners(face + 0.02, side * half), [0, height]), WALL, [0, 0, 0]);
    const end = Math.sign(z - 32) * half;
    const [near, far] = [Math.min(end, end * 1.006), Math.max(end, end * 1.006)];
    addBox(put, stripe, [-face + 0.42, -face + 0.54], [0.4, height - 0.5], [near, far]);
    const crown = face + FLARE.out + 0.05;
    addBox(put, CREAM, [-crown, crown], [height, height + 0.16], [-half - 0.03, half + 0.03]);
    addBox(put, '#c9c5ba', [-0.6, 0.5], [height + 0.16, height + 0.42], [-1.2, 0.9]);
}

// The podium with its restaurants, and the pool on its roof.
function addPodium(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#e6dcc6', [-57.4, -52.95], [0, DECK], [26.4, 37.2], 1);
    addBox(put, '#e6dcc6', [-52.95, -50.3], [0, DECK * 0.86], [26.4, 31.5], 1);
    addBox(put, '#c5b79f', [-57.3, -53.05], [DECK, DECK + 0.02], [26.5, 37.1]);
    for (const [x0, x1, z0, z1] of [
        [-57.43, -52.92, 26.36, 26.42],
        [-57.43, -52.92, 37.18, 37.24],
        [-57.43, -57.37, 26.42, 37.18],
    ] as const) {
        addBox(put, '#8fb6c9', [x0, x1], [DECK - 0.1, DECK + 0.13], [z0, z1]);
    }
    addBox(put, '#e9e6dc', [-56.2, -54], [DECK, DECK + 0.04], [31.3, 33.7]);
    addBox(put, '#49b2cc', [-56.1, -54.1], [DECK, DECK + 0.05], [31.4, 33.6]);
    put(new CylinderGeometry(0.3, 0.3, 0.05, 12), '#49b2cc', [-55.5, DECK + 0.03, 34.8]);
    put(new CylinderGeometry(0.72, 0.72, 0.4, 8), '#d98a4a', [-54.4, DECK + 0.2, 28]);
    put(new CylinderGeometry(0.2, 0.9, 0.22, 8), '#eee9dc', [-54.4, DECK + 0.51, 28]);
    addSlideTower(pieces, {
        ...{ x: -56.55, z: 30.1, turn: 0.35, base: DECK, height: 0.8 },
        colours: ['#e2b33a', '#e2b33a'],
        frame: '#dfe5e8',
    });
    [-56.7, -56.1, -55.5, -54.9, -54.3, -53.7].forEach((x, i) => {
        addParasol(put, x, 35.7, i % 2 ? '#d8604a' : '#f1ede2', DECK);
        addParasol(put, x + 0.2, 36.4, i % 2 ? '#e2b33a' : '#f1ede2', DECK);
    });
}

function addGarage(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#4c4f54', [-61.2, -57.7], [0, 1.4], [30.4, 38.9]);
    for (const up of [0.4, 0.85, 1.3]) {
        addBox(put, '#ddd5c4', [-61.35, -57.55], [up, up + 0.16], [30.25, 39.05]);
    }
}

// The canopy over the drive, set at an angle to the tower.
function addEntrance(pieces: Pieces): void {
    const put = pieces.group(-49.55, 33.6, 1, { turn: Math.PI / 4 });
    addBox(put, '#f3f1ea', [-1.05, 1.05], [0.62, 0.7], [-0.48, 0.48]);
    put(slopes(1.7, 0.1, 0.66, 0.6), '#5fa3c4', [0, 0.75, 0]);
    for (const x of [-0.85, 0.85]) {
        for (const z of [-0.36, 0.36]) {
            put(new CylinderGeometry(0.035, 0.05, 0.62, 8, 1, true), TAN, [x, 0.31, z]);
        }
    }
}

export function addPixarPlaceHotel(pieces: Pieces): void {
    PLACE_SLABS.forEach((slab) => addSlab(pieces, slab));
    const link = pieces.group(0, 0);
    addBox(link, WALL, [-51.6, -50.75], [0, PLACE_TOWER.height + 0.3], [31.2, 32.4]);
    addPodium(pieces);
    addGarage(pieces);
    addEntrance(pieces);
}

const box = (x0: number, x1: number, z0: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];
export const pixarPlaceFootprints = (): readonly Flat[] => [
    ...PLACE_SLABS.map(({ x, z, depth, length }) =>
        box(x - depth / 2, x + depth / 2, z - length / 2, z + length / 2),
    ),
    box(-57.4, -50.3, 26.4, 37.2),
    box(-61.35, -57.55, 30.25, 39.05),
];
