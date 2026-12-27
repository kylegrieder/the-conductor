import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addFrontierRoofs } from './frontier-roofs';
import { addFlag } from './river-boats';
import { rockStack } from './rock-shapes';
import { slopes, wedge } from './shapes';
import { addFence, addTimber, type Line } from './timber';
import { addBlockhouse, addPalisade } from './tom-sawyer-island';
import { addUmbrella } from './umbrellas';

interface Site {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
}
const at = (pieces: Pieces, { x, z, turn }: Site) => pieces.group(x, z, 1, { turn });
const block = (site: Site, wide: number, deep: number): Flat =>
    placed(site, [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ]);

type Spot = readonly [x: number, z: number];

// The Golden Horseshoe's walls on the street, its corner and its west side, walked with the
// saloon on the left.
export const HORSESHOE: readonly (readonly [from: Spot, to: Spot])[] = [
    [
        [-10.55, -33.06],
        [-11.86, -33.06],
    ],
    [
        [-11.86, -33.06],
        [-12.46, -32.3],
    ],
    [
        [-12.46, -32.3],
        [-12.16, -31.24],
    ],
];
const [OCHRE, CREAM, DRAPES, GILT] = ['#cf9560', '#ece0b8', '#7a2a40', '#c99a3a'];
const VERANDA = 0.46;

function addHorseshoeWall(pieces: Pieces, from: Spot, to: Spot, sign: boolean): void {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dz);
    const site = {
        x: (from[0] + to[0]) / 2,
        z: (from[1] + to[1]) / 2,
        turn: Math.atan2(-dz, dx),
    };
    const put = at(pieces, site);
    put(new BoxGeometry(long, 1.12, 0.05), OCHRE, [0, 0.56, 0]);
    // Posts, the balcony they carry, and its turned balustrade
    put(new BoxGeometry(long + 0.12, 0.05, 0.24), CREAM, [0, VERANDA, 0.12]);
    const bays = Math.max(2, Math.round(long / 0.36));
    for (let i = 0; i <= bays; i++) {
        const x = (i / bays - 0.5) * long;
        put(new BoxGeometry(0.034, VERANDA, 0.034), CREAM, [x, VERANDA / 2, 0.21]);
        put(new BoxGeometry(0.036, 0.16, 0.036), CREAM, [x, VERANDA + 0.1, 0.22]);
        if (i === bays) break;
        const middle = x + long / bays / 2;
        for (const [y, tall, glass] of [
            [0.2, 0.26, '#4a3630'],
            [0.68, 0.2, DRAPES],
        ] as const) {
            const wide = 0.15;
            put(new BoxGeometry(wide + 0.04, tall + 0.03, 0.02), CREAM, [middle, y, 0.026]);
            put(new BoxGeometry(wide, tall, 0.02), glass, [middle, y, 0.034]);
            const arch = new CylinderGeometry(
                wide / 2 + 0.02,
                wide / 2 + 0.02,
                0.02,
                8,
                1,
                false,
                0,
                Math.PI,
            );
            put(arch.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), glass, [
                middle,
                y + tall / 2,
                0.034,
            ]);
        }
        put(new BoxGeometry(0.03, 0.1, 0.07), CREAM, [middle + 0.1, 0.95, 0.05]);
        put(new BoxGeometry(0.03, 0.1, 0.07), CREAM, [middle - 0.1, 0.95, 0.05]);
    }
    const rail: Line = [
        [-long / 2, VERANDA + 0.025, 0.225],
        [long / 2, VERANDA + 0.025, 0.225],
    ];
    addFence(put, rail, { colour: CREAM, height: 0.13, bars: 2, gap: 0.075, thick: 0.013 });
    put(new BoxGeometry(long + 0.06, 0.06, 0.16), CREAM, [0, 1.02, 0.05]);
    put(new BoxGeometry(long, 0.2, 0.07), OCHRE, [0, 1.14, 0]);
    put(new BoxGeometry(long + 0.04, 0.03, 0.1), CREAM, [0, 1.25, 0]);
    for (const end of [-1, 1]) {
        put(new CylinderGeometry(0.028, 0.018, 0.07, 7), GILT, [end * (long / 2 - 0.08), 1.3, 0]);
        put(new ConeGeometry(0.024, 0.06, 7), GILT, [end * (long / 2 - 0.08), 1.36, 0]);
    }
    if (sign) addHorseshoeSign(put);
}

function addHorseshoeSign(put: Put): void {
    const curve = (radius: number, thick: number) =>
        new CylinderGeometry(radius, radius, thick, 14, 1, false, 0, Math.PI)
            .rotateZ(Math.PI / 2)
            .rotateY(Math.PI / 2)
            .scale(1, 0.55, 1);
    put(curve(0.38, 0.07), CREAM, [0, 1.25, 0.01]);
    put(curve(0.35, 0.08), OCHRE, [0, 1.25, 0.012]);
    put(new BoxGeometry(0.46, 0.035, 0.02), GILT, [0, 1.34, 0.055]);
    put(new BoxGeometry(0.34, 0.03, 0.02), GILT, [0, 1.28, 0.055]);
    // The board that hangs on the balustrade
    put(new BoxGeometry(0.62, 0.16, 0.02), '#f3eedd', [0, VERANDA + 0.06, 0.25]);
    put(new BoxGeometry(0.5, 0.045, 0.02), '#8a5a34', [0, VERANDA + 0.05, 0.256]);
}

export const PIONEER: Site = { x: -8.95, z: -33.17, turn: Math.PI };
const [LOGS, SHINGLE, DARK] = ['#8e7a62', '#6b5f52', '#5a4a3c'];

// Pioneer Mercantile, a log cabin with a gable, a shingled porch and a green sign.
function addPioneer(pieces: Pieces): void {
    const put = at(pieces, PIONEER);
    put(new BoxGeometry(1.05, 0.84, 0.3), LOGS, [0, 0.42, -0.13], undefined, WALL.logs);
    put(wedge(1.24, 0.24, 0.72), SHINGLE, [0, 0.82, -0.3]);
    put(wedge(1.02, 0.2, 0.02), LOGS, [0, 0.83, 0.03], undefined, WALL.logs);
    // Crossed log ends at the corners
    for (const x of [-0.54, 0.54]) {
        for (let i = 0; i < 6; i++) {
            const log = new CylinderGeometry(0.028, 0.028, 0.09, 5).rotateX(Math.PI / 2);
            put(log, '#a08a6e', [x, 0.09 + i * 0.13, 0.04]);
        }
    }
    put(new BoxGeometry(0.62, 0.17, 0.03), '#2f5a47', [0, 0.62, 0.05]);
    const arch = new CylinderGeometry(0.2, 0.2, 0.03, 10, 1, false, 0, Math.PI);
    put(
        arch
            .rotateZ(Math.PI / 2)
            .rotateY(Math.PI / 2)
            .scale(1, 0.5, 1),
        '#2f5a47',
        [0, 0.7, 0.05],
    );
    put(new BoxGeometry(0.46, 0.06, 0.02), '#efe6cc', [0, 0.68, 0.063]);
    put(new BoxGeometry(0.5, 0.045, 0.02), '#b8402f', [0, 0.59, 0.063]);
    // The two lower wings, one with a green and white gable
    for (const [x, wide] of [
        [1.02, 0.98],
        [-0.84, 0.62],
    ] as const) {
        put(new BoxGeometry(wide, 0.58, 0.2), '#7e6b55', [x, 0.29, -0.14], undefined, WALL.planks);
        put(new BoxGeometry(wide, 0.02, 0.42), SHINGLE, [x, 0.62, -0.22], (roof) => {
            roof.rotation.x = 0.2;
        });
    }
    put(wedge(0.66, 0.26, 0.3), '#5f9a6e', [1.02, 0.64, -0.2]);
    put(wedge(0.54, 0.2, 0.02), '#f0eee2', [1.02, 0.65, -0.03]);
    addPorch(put, [-1.12, 1.48], 0.4, 0.2);
    put(new BoxGeometry(0.3, 0.3, 0.02), '#3a2c24', [0, 0.17, 0.03]);
}

// A shingled lean-to on braced posts, standing out from a front.
function addPorch(
    put: Put,
    [from, to]: readonly [number, number],
    high: number,
    reach: number,
): void {
    const [wide, middle] = [to - from, (from + to) / 2];
    put(
        new BoxGeometry(wide, 0.02, reach + 0.1),
        SHINGLE,
        [middle, high + 0.03, reach / 2],
        (roof) => {
            roof.rotation.x = 0.24;
        },
    );
    const posts = Math.max(1, Math.round(wide / 0.45));
    for (let i = 0; i <= posts; i++) {
        const x = from + 0.03 + ((wide - 0.06) * i) / posts;
        put(new BoxGeometry(0.034, high, 0.034), DARK, [x, high / 2, reach]);
        for (const side of [-0.08, 0.08]) {
            if ((i === 0 && side < 0) || (i === posts && side > 0)) continue;
            addTimber(put, DARK, [x, high - 0.1, reach], [x + side, high, reach], 0.018);
        }
    }
}

export const WESTWARD_HO: Site = { x: -6.77, z: -34.47, turn: -0.71 };
export const SHOOTING: Site = { x: -7.45, z: -35.16, turn: -0.604 };

function addWestwardHo(put: Put): void {
    put(new BoxGeometry(0.68, 0.46, 0.7), '#8a6a4a', [0, 0.23, 0], undefined, WALL.planks);
    put(wedge(0.82, 0.24, 0.8), '#6f6050', [0, 0.46, 0]);
    put(wedge(0.68, 0.2, 0.02), '#8a6a4a', [0, 0.46, 0.36], undefined, WALL.planks);
    put(new BoxGeometry(0.4, 0.08, 0.02), '#3a2a1e', [0, 0.44, 0.375]);
    put(new BoxGeometry(0.3, 0.03, 0.02), '#efe6cc', [0, 0.44, 0.381]);
    addPorch(shifted(put, 0.35), [-0.38, 0.38], 0.34, 0.16);
}

// The open front of the shooting gallery, with its counter and the desert town behind it.
function addShooting(put: Put): void {
    const [wide, deep] = [1.02, 0.94];
    put(new BoxGeometry(wide, 0.5, deep - 0.2), '#8a5e3c', [0, 0.25, -0.1], undefined, WALL.logs);
    put(new BoxGeometry(wide - 0.12, 0.28, 0.02), '#d9a868', [0, 0.28, 0.275]);
    for (const [x, tall, colour] of [
        [-0.3, 0.16, '#a8643e'],
        [-0.1, 0.11, '#6f8a4e'],
        [0.12, 0.2, '#8e6a4a'],
        [0.32, 0.13, '#b5764a'],
    ] as const) {
        put(new BoxGeometry(0.12, tall, 0.03), colour, [x, 0.15 + tall / 2, 0.29]);
    }
    put(new BoxGeometry(wide, 0.15, 0.06), '#5e4230', [0, 0.075, 0.42]);
    put(wedge(deep + 0.14, 0.32, wide + 0.12).rotateY(Math.PI / 2), SHINGLE, [0, 0.46, 0]);
    for (const x of [-0.48, 0, 0.48]) put(new BoxGeometry(0.04, 0.46, 0.04), DARK, [x, 0.23, 0.44]);
}

const shifted =
    (put: Put, out: number): Put =>
    (geometry, colour, [x, y, z], adjust, windows) =>
        put(geometry, colour, [x, y, z + out], adjust, windows);

// The stockade across the way in from the hub, with a log blockhouse at each end.
export const GATE = { x: -5.3, north: -33.68, south: -32.92 } as const;
const BLOCKHOUSES = [
    [-5.36, -34.1, 0.3],
    [-6.2, -32.06, 0.34],
] as const;

function addGate(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const { x, north, south } = GATE;
    for (const z of [north, south]) {
        put(new CylinderGeometry(0.04, 0.046, 0.72, 7), '#6b4f38', [x, 0.36, z]);
    }
    addTimber(put, '#6b4f38', [x, 0.66, north - 0.08], [x, 0.66, south + 0.08], 0.05);
    put(new BoxGeometry(0.03, 0.11, 0.56), '#3a2a1e', [x, 0.55, (north + south) / 2]);
    put(new BoxGeometry(0.036, 0.04, 0.46), '#efe6cc', [x, 0.55, (north + south) / 2]);
    const log = '#6b4f38';
    addPalisade(
        put,
        [
            [x, 0, north],
            [x, 0, north - 0.26],
        ],
        0.5,
        log,
    );
    addPalisade(
        put,
        [
            [x, 0, south],
            [x, 0, -32.24],
            [-6.02, 0, -32.06],
        ],
        0.5,
        log,
    );
    for (const [bx, bz, size] of BLOCKHOUSES) addBlockhouse(put, bx, bz, size, 0.72, log);
}

// Mint posts and a grey-green roof with white cresting, open to the Mark Twain on its west side.
export const PAVILION: Site = { x: -14.02, z: -34.9, turn: -Math.PI / 2 };

function addPavilion(put: Put): void {
    const [mint, roof, trim] = ['#8fbfa0', '#6f857a', '#f2f1ea'];
    const [long, deep, eaves] = [2.16, 0.46, 0.4];
    put(slopes(long, 0.19, deep + 0.1, 0.72), roof, [0, eaves + 0.095, 0]);
    put(new BoxGeometry(long * 0.74, 0.02, 0.05), roof, [0, eaves + 0.2, 0]);
    put(wedge(0.5, 0.2, deep + 0.2), roof, [0, eaves, 0.02]);
    put(wedge(0.42, 0.16, 0.02), trim, [0, eaves + 0.005, deep / 2 + 0.125]);
    put(new CylinderGeometry(0.05, 0.05, 0.02, 10).rotateX(Math.PI / 2), '#2c2f30', [
        0,
        eaves + 0.07,
        deep / 2 + 0.14,
    ]);
    put(new BoxGeometry(long, 0.035, 0.012), trim, [0, eaves + 0.01, deep / 2 + 0.05]);
    put(new BoxGeometry(long * 0.76, 0.03, 0.01), trim, [0, eaves + 0.22, 0]);
    for (const x of [-0.6, 0.6]) {
        put(new BoxGeometry(0.4, 0.07, 0.02), trim, [x, eaves - 0.035, deep / 2 + 0.07]);
        put(new BoxGeometry(0.3, 0.025, 0.02), '#4a5a50', [x, eaves - 0.035, deep / 2 + 0.076]);
    }
    for (let i = 0; i <= 8; i++) {
        const x = (i / 8 - 0.5) * (long - 0.08);
        for (const z of [-deep / 2, deep / 2]) {
            put(new BoxGeometry(0.026, eaves, 0.026), mint, [x, eaves / 2, z]);
            put(new BoxGeometry(0.05, 0.09, 0.05), '#9c5240', [x, 0.045, z]);
            put(new BoxGeometry(0.1, 0.03, 0.012), trim, [x, eaves - 0.05, z]);
        }
    }
}

const BOOTH: Site = { x: -14.68, z: -36.56, turn: 0.25 };
const KIOSK: Site = { x: -14.3, z: -36.8, turn: -0.4 };

function addLanding(pieces: Pieces): void {
    addPavilion(at(pieces, PAVILION));
    const booth = at(pieces, BOOTH);
    booth(new BoxGeometry(0.28, 0.32, 0.4), '#9fcab0', [0, 0.16, 0], undefined, WALL.planks);
    booth(slopes(0.38, 0.14, 0.5, 0.15), '#7d8a86', [0, 0.39, 0]);
    booth(new BoxGeometry(0.29, 0.1, 0.16), '#f2f1ea', [0, 0.2, 0]);
    const kiosk = at(pieces, KIOSK);
    kiosk(new BoxGeometry(0.24, 0.22, 0.2), '#a07a54', [0, 0.11, 0], undefined, WALL.planks);
    kiosk(slopes(0.36, 0.1, 0.3, 0.2), '#c9bfa6', [0, 0.27, 0]);
    // Historic flags behind the landing
    const colours = [
        ['#b03a3a', '#f0eee6'],
        ['#2f4a86', '#f0eee6'],
        ['#f0eee6', '#b03a3a'],
        ['#c9a23a', '#a83232'],
        ['#f0eee6', '#2f4a86'],
    ] as const;
    const put = pieces.group(0, 0);
    for (let i = 0; i < 9; i++) {
        const [x, z] = [-13.6 + 0.09 * Math.min(0, i - 3), -33.55 - i * 0.34];
        put(new CylinderGeometry(0.009, 0.012, 1.1, 5), '#eeeeea', [x, 0.55, z]);
        put(new IcosahedronGeometry(0.02, 0), GILT, [x, 1.11, z]);
        addFlag(put, [x, 1.06, z], colours[i % colours.length] ?? colours[0], 0.17);
    }
}

export const PETRIFIED_TREE = [-14.74, -32.2] as const;

function addPetrifiedTree(pieces: Pieces): void {
    const put = pieces.group(...PETRIFIED_TREE);
    const paint = { side: '#e4d8c0', ledge: '#efe6d2', shade: '#c08a55' };
    const stump = rockStack(
        [
            { y: 0, radius: 0.2 },
            { y: 0.1, radius: 0.17 },
            { y: 0.16, radius: 0.105 },
            { y: 0.38, radius: 0.08 },
        ],
        { sides: 8, seed: 3, rough: 0.22, paint },
    );
    put(stump, 'painted', [0, 0, 0]);
    put(new CylinderGeometry(0.094, 0.098, 0.018, 9), '#3a3d40', [0, 0.27, 0]);
    put(new CylinderGeometry(0.29, 0.29, 0.02, 12), '#6f8a48', [0, 0.01, 0]);
    const ring: Line = Array.from({ length: 13 }, (_, i) => {
        const angle = (i / 6) * Math.PI;
        return [Math.sin(angle) * 0.3, 0, Math.cos(angle) * 0.3];
    });
    addFence(put, ring, { colour: '#222426', height: 0.09, gap: 0.08, thick: 0.008 });
}

function addCactus(put: Put, x: number, z: number, tall: number): void {
    const green = '#5e8a3c';
    put(new CylinderGeometry(0.035, 0.04, tall, 6), green, [x, tall / 2, z]);
    for (const [side, share] of [
        [-1, 0.45],
        [1, 0.6],
    ] as const) {
        addTimber(put, green, [x, tall * share, z], [x + side * 0.09, tall * share, z], 0.035);
        addTimber(
            put,
            green,
            [x + side * 0.09, tall * share, z],
            [x + side * 0.09, tall * (share + 0.35), z],
            0.035,
        );
    }
}

export const CACTI = [
    [-10.95, -35.45, 0.62],
    [-11.35, -35.2, 0.45],
    [-10.6, -35.62, 0.4],
    [-12.72, -35.75, 0.5],
    [-12.55, -36, 0.36],
    [-9.15, -35.2, 0.4],
] as const;

// Zocalo Park with its cactus and strings of paper flags, and the restaurant's patio.
function addZocalo(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    CACTI.forEach(([x, z, tall]) => addCactus(put, x, z, tall));
    for (const [x, z, colour] of [
        [-11.1, -35.6, '#c0392b'],
        [-10.8, -35.25, '#e67e22'],
        [-11.5, -35.4, '#d8537e'],
        [-12.65, -35.55, '#e67e22'],
        [-10.35, -35.4, '#c0392b'],
        [-9.0, -35.05, '#d8537e'],
        [-9.0, -37.75, '#b8336a'],
        [-8.72, -38.05, '#b8336a'],
        [-7.7, -37.78, '#b8336a'],
    ] as const) {
        put(new IcosahedronGeometry(0.13, 0).scale(1.2, 0.7, 1), colour, [x, 0.07, z]);
    }
    const strings = [
        [-11.7, -34.98, -10.3, -35.75],
        [-9.35, -36.3, -8.3, -37.35],
    ] as const;
    const paper = ['#e0503c', '#f0b63a', '#3f9a8a', '#d8537e', '#5a7ac0'] as const;
    for (const [x0, z0, x1, z1] of strings) {
        for (const [x, z] of [
            [x0, z0],
            [x1, z1],
        ] as const) {
            put(new BoxGeometry(0.02, 0.62, 0.02), DARK, [x, 0.31, z]);
        }
        for (let i = 1; i < 12; i++) {
            const share = i / 12;
            const y = 0.6 - 0.3 * share * (1 - share);
            const flag = new BoxGeometry(0.07, 0.055, 0.008);
            put(flag, paper[i % paper.length] ?? paper[0], [
                x0 + (x1 - x0) * share,
                y,
                z0 + (z1 - z0) * share,
            ]);
        }
    }
    for (const [x, z] of [
        [-8.95, -36.6],
        [-8.55, -36.4],
        [-8.75, -37.05],
        [-8.35, -36.9],
        [-8.2, -37.3],
        [-12.45, -34.05],
        [-11.75, -34.1],
    ] as const) {
        addUmbrella(put, x, z, x > -9 ? '#d9743c' : '#e8d9b0');
    }
    // The restaurant's stucco arches, under a terracotta edge
    for (const [x, z, wide, turn] of [
        [-8.58, -39.31, 1.24, -1.06],
        [-8.33, -37.72, 1.3, -0.1],
    ] as const) {
        const wall = pieces.group(x, z, 1, { turn });
        wall(new BoxGeometry(wide, 0.72, 0.06), '#d9a25e', [0, 0.36, 0], undefined, WALL.arcade);
        wall(new BoxGeometry(wide + 0.06, 0.05, 0.12), '#b5663f', [0, 0.74, 0]);
    }
}

export function addFrontierland(pieces: Pieces): void {
    HORSESHOE.forEach(([from, to], i) => addHorseshoeWall(pieces, from, to, i === 0));
    addPioneer(pieces);
    addFrontierRoofs(pieces.group(0, 0));
    addWestwardHo(at(pieces, WESTWARD_HO));
    addShooting(at(pieces, SHOOTING));
    addGate(pieces);
    addLanding(pieces);
    addPetrifiedTree(pieces);
    addZocalo(pieces);
}

export function frontierlandFootprints(): readonly Flat[] {
    const { x, north, south } = GATE;
    return [
        block(WESTWARD_HO, 0.72, 0.74),
        block(SHOOTING, 1.06, 0.98),
        block(BOOTH, 0.3, 0.42),
        block(KIOSK, 0.26, 0.22),
        circle(...PETRIFIED_TREE, 0.3),
        ...BLOCKHOUSES.map(([bx, bz, size]) => block({ x: bx, z: bz, turn: 0 }, size, size)),
        [
            x - 0.05,
            north + 0.04,
            x + 0.05,
            north + 0.04,
            x + 0.05,
            north - 0.3,
            x - 0.05,
            north - 0.3,
        ],
        [x - 0.05, south - 0.04, x + 0.05, south - 0.04, x + 0.05, -32.2, x - 0.05, -32.2],
        ...CACTI.map(([cx, cz]) => circle(cx, cz, 0.08)),
    ];
}

// Roofs on posts, which guests walk under but nothing grows through.
export const frontierlandRoofs = (): readonly Flat[] => [
    block(PAVILION, 2.26, 0.6),
    ...HORSESHOE.map(([[ax, az], [bx, bz]]) =>
        block({ x: (ax + bx) / 2, z: (az + bz) / 2, turn: Math.atan2(az - bz, bx - ax) }, 1.3, 0.5),
    ),
    block({ ...PIONEER, z: PIONEER.z - 0.05 }, 3, 0.5),
];
