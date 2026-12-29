import { CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, type Span } from './boxes';
import { circle, placed, points } from './outline';
import type { Parked } from './parking-structures';
import type { Pieces, Put } from './pieces';
import { addParasol, addSlideTower } from './pool-deck';
import { prism, slopes } from './shapes';
import { addTimber } from './timber';

const TAN = '#d8a873';
const CREAM = '#ead9bb';
const WALL = '#e3e9ee';
const GLASS = '#3d4249';
const DECK = 0.95;
// The lower roof beside it, with the larger of the two splash pads.
const SPLASH = 0.88;
const TILES: Readonly<Record<string, string>> = {
    b: '#3f8fd6',
    c: '#4fc3da',
    w: '#eef0ec',
    y: '#e9b949',
    n: '#2f5fa8',
};
const SPLASH_PAD = ['bccb', 'ccbw', 'bcyb', 'wbcb', 'bnnb', 'bnny', 'wbbw', 'bwyb', 'cbyc', 'bcbb'];
const SLIDE_PAD = [' bbc ', 'bbcb ', 'bywcb', 'byywb', 'cbyb ', 'bcbb '];
// The sun umbrellas, in groups beside the pool as the aerial photograph has them.
const RED_SHADES = [
    ...[-55.6, -55.3].flatMap((x) => [32, 32.3, 33.5, 33.9].map((z) => [x, z] as const)),
    ...[-53.9, -53.6].flatMap((x) =>
        [31.9, 32.2, 32.6, 33, 33.6, 34, 35.3].map((z) => [x, z] as const),
    ),
    ...([
        [-55.2, 26.9],
        [-55, 26.7],
        [-55.6, 27.7],
        [-54.3, 29.6],
        [-53.9, 29.6],
        [-54.1, 30.1],
        [-54.3, 30.5],
        [-53.9, 30.5],
    ] as const),
] as const;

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
    { x: -50.28, z: 29.6, depth: 1.9, length: 5.5, stripe: '#e2b33a' },
    { x: -51.45, z: 34.8, depth: 1.9, length: 4.7, stripe: '#c8503c' },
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
    addBox(put, '#dddbd3', [-crown, crown], [height, height + 0.16], [-half - 0.03, half + 0.03]);
    addBox(put, '#c9c5ba', [-0.6, 0.5], [height + 0.16, height + 0.42], [-1.2, 0.9]);
}

// The podium with its restaurants, in three parts of nearly the same height.
function addPodium(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#e6dcc6', [-55.9, -53.2], [0, DECK], [26.4, 37.2], 1);
    addBox(put, '#e6dcc6', [-53.2, -51.2], [0, SPLASH - 0.02], [26.4, 31.6], 1);
    addBox(put, '#e6dcc6', [-53.2, -52.3], [0, SPLASH - 0.02], [31.6, 37.2], 1);
    addBox(put, '#d8d1c0', [-55.8, -53.24], [DECK, DECK + 0.02], [26.5, 37.1]);
    for (const [x0, x1, z0, z1] of [
        [-55.94, -53.18, 26.36, 26.42],
        [-55.94, -53.18, 37.18, 37.24],
        [-55.94, -55.88, 26.42, 37.18],
    ] as const) {
        addBox(put, '#8fb6c9', [x0, x1], [DECK - 0.1, DECK + 0.13], [z0, z1]);
    }
    // The covered way at the southern foot, and the bridge from the garage
    addBox(put, '#e9e6dc', [-54.1, -50.5], [0.42, 0.5], [37.25, 37.7]);
    for (const x of [-53.9, -52.8, -51.7, -50.7]) {
        addBox(put, CREAM, [x - 0.04, x + 0.04], [0, 0.42], [37.56, 37.64]);
    }
    addBox(put, '#c9c5ba', [-57.6, -55.9], [0.5, 0.62], [32.35, 32.95]);
}

const mosaic = (
    put: Put,
    base: number,
    [x, z]: readonly [number, number],
    rows: readonly string[],
) =>
    rows.forEach((row, j) =>
        [...row].forEach((tile, i) => {
            const colour = TILES[tile];
            if (!colour) return;
            const [west, north] = [x + i * 0.3, z + j * 0.3];
            addBox(put, colour, [west, west + 0.3], [base, base + 0.012], [north, north + 0.3]);
        }),
    );

// The pool deck: a meeting hall under a round roof, a long pool, and two bright splash pads.
function addPoolDeck(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const floor = DECK + 0.02;
    put(new CylinderGeometry(0.72, 0.72, 0.4, 8), '#d9d2c2', [-54.2, floor + 0.2, 28.05]);
    put(new CylinderGeometry(0.34, 0.82, 0.16, 8), '#6f6c69', [-54.2, floor + 0.48, 28.05]);
    put(new CylinderGeometry(0.1, 0.34, 0.08, 8), '#b9c3c8', [-54.2, floor + 0.6, 28.05]);
    addBox(put, '#e3ded1', [-55.6, -55], [floor, floor + 0.34], [29.25, 30.75], 1);
    addBox(put, '#7d8d9c', [-55.66, -54.94], [floor + 0.34, floor + 0.4], [29.19, 30.81]);
    addBox(put, '#e3ded1', [-55.55, -54.05], [floor, floor + 0.4], [31.15, 31.55], 1);
    addBox(put, '#a7a7a6', [-55.62, -53.98], [floor + 0.4, floor + 0.46], [31.1, 31.6]);
    addBox(put, '#f0ece2', [-54.98, -54.28], [floor, floor + 0.02], [31.95, 33.7]);
    addBox(put, '#49b2cc', [-54.88, -54.38], [floor, floor + 0.03], [32.05, 33.6]);
    mosaic(put, SPLASH - 0.02, [-53.1, 26.5], SPLASH_PAD);
    mosaic(put, floor, [-55.7, 34.2], SLIDE_PAD);
    addSlideTower(pieces, {
        ...{ x: -55.5, z: 36.1, turn: Math.PI / 2, base: floor, height: 0.85 },
        colours: ['#66c5c4', '#66c5c4'],
        frame: '#5fb4cb',
    });
    // The lamp and its yellow ball, on the lawn below the towers
    addBox(put, '#5d6148', [-52.6, -51.75], [SPLASH - 0.02, SPLASH], [30.3, 31.1]);
    put(new SphereGeometry(0.12, 10, 8), '#e2b33a', [-52.2, SPLASH + 0.1, 30.7]);
    RED_SHADES.forEach(([x, z]) => addParasol(put, x, z, '#d5383c', floor));
}

function addGarage(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const [[west, east], [north, south]] = [GARAGE.x, GARAGE.z];
    addBox(put, '#4c4f54', [west + 0.15, east - 0.15], [0, 0.92], [north + 0.15, south - 0.15]);
    for (const up of [0.3, 0.62]) {
        addBox(put, '#ddd5c4', [west, east], [up, up + 0.14], [north, south]);
    }
    addBox(
        put,
        '#bfb39c',
        [west + 0.04, east - 0.04],
        [0.92, GARAGE.top],
        [north + 0.04, south - 0.04],
    );
    for (const [x, z] of [
        [
            [west, east],
            [north, north + 0.05],
        ],
        [
            [west, east],
            [south - 0.05, south],
        ],
        [
            [west, west + 0.05],
            [north + 0.05, south - 0.05],
        ],
        [
            [east - 0.05, east],
            [north + 0.05, south - 0.05],
        ],
    ] satisfies readonly (readonly [Span, Span])[]) {
        addBox(put, '#ddd5c4', x, [0.92, GARAGE.top + 0.13], z);
    }
}

const GARAGE = { x: [-61.45, -57.6], z: [30.1, 39.05], top: 1 } as const;
export const placeGarageBays = (): readonly Parked[] =>
    [-61.1, -59.85, -59.35, -57.95].flatMap((x, row) =>
        Array.from({ length: 25 }, (_, i) => ({
            at: [x, GARAGE.top + 0.02, 30.6 + i * 0.33],
            turn: row % 2 ? -Math.PI / 2 : Math.PI / 2,
        })),
    );

// The canopy over the drive, set at an angle to the tower.
const ENTRANCE = { x: -49.2, z: 33.5, turn: Math.PI / 4 } as const;
const ENTRANCE_POSTS = [-0.85, 0.85].flatMap((x) => [-0.36, 0.36].map((z) => [x, z] as const));

function addEntrance(pieces: Pieces): void {
    const put = pieces.group(ENTRANCE.x, ENTRANCE.z, 1, { turn: ENTRANCE.turn });
    addBox(put, '#f3f1ea', [-1.05, 1.05], [0.62, 0.7], [-0.48, 0.48]);
    put(slopes(1.7, 0.1, 0.66, 0.6), '#5fa3c4', [0, 0.75, 0]);
    for (const [x, z] of ENTRANCE_POSTS) {
        put(new CylinderGeometry(0.035, 0.05, 0.62, 8, 1, true), TAN, [x, 0.31, z]);
    }
}

export function addPixarPlaceHotel(pieces: Pieces): void {
    PLACE_SLABS.forEach((slab) => addSlab(pieces, slab));
    const link = pieces.group(0, 0);
    addBox(link, WALL, [-52.35, -50.6], [0, PLACE_TOWER.height + 0.3], [31.5, 32.75]);
    addPodium(pieces);
    addPoolDeck(pieces);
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
    box(-55.9, -51.2, 26.4, 31.6),
    box(-55.9, -52.3, 31.6, 37.2),
    box(-52.35, -50.6, 31.5, 32.75),
    box(-61.45, -57.6, 30.1, 39.05),
    ...points(placed(ENTRANCE, ENTRANCE_POSTS)).map(({ x, y: z }) => circle(x, z, 0.05)),
];

// The same with the canopy over the way into its garage.
export const pixarPlaceCovers = (): readonly Flat[] => [
    ...pixarPlaceFootprints(),
    box(-54.1, -50.5, 37.25, 37.7),
];
