import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { prism, wedge } from './shapes';
import { addFence, addTimber, type Point } from './timber';

type Spot = readonly [x: number, z: number];
export interface Berth {
    readonly x: number;
    readonly z: number;
    // Which way the bow points.
    readonly turn: number;
}

// Half of a boat's outline from stern to bow, mirrored to the other side.
const hull = (half: readonly Spot[]): readonly Spot[] => [
    ...half,
    ...half.toReversed().map(([x, z]): Spot => [-x, z]),
];
const grown = (outline: readonly Spot[], share: number) =>
    outline.map(([x, z]): Spot => [x * share, z * share]);

const TWAIN_HULL = hull([
    [0.34, -1.58],
    [0.43, -1.3],
    [0.45, 0],
    [0.42, 0.95],
    [0.29, 1.36],
    [0.07, 1.6],
]);
export const TWAIN: Berth = { x: -15.86, z: -35, turn: 0 };
const [WHITE, DOORS] = ['#f4f3ee', '#7a3028'];
const [BLACK, GOLD] = ['#1b1e22', '#d9ae3a'];

// An open deck: its floor, a rail round it, and thin posts up to the next one.
function addDeck(put: Put, floor: number, ceiling: number, share: number): void {
    const edge = grown(TWAIN_HULL, share);
    put(prism(edge, [floor - 0.035, floor]), WHITE, [0, 0, 0]);
    const rail = [...edge, ...edge.slice(0, 1)].map(([x, z]): Point => [x, floor, z]);
    addFence(put, rail, { colour: WHITE, height: 0.1, gap: 0.09, thick: 0.011 });
    edge.forEach(([x, z], i) => {
        const [nx, nz] = edge[(i + 1) % edge.length] ?? [x, z];
        const count = Math.max(1, Math.round(Math.hypot(nx - x, nz - z) / 0.22));
        for (let j = 0; j < count; j++) {
            const at = [x + ((nx - x) * j) / count, z + ((nz - z) * j) / count] as const;
            const post = new BoxGeometry(0.018, ceiling - floor, 0.018);
            put(post, WHITE, [at[0] * 0.98, (floor + ceiling) / 2, at[1] * 0.98]);
        }
    });
}

function addStacks(put: Put): void {
    const [z, top] = [0.72, 2.2];
    for (const x of [-0.25, 0.25]) {
        put(new CylinderGeometry(0.045, 0.045, top - 0.8, 9), BLACK, [x, 0.8 + (top - 0.8) / 2, z]);
        for (const y of [1.02, 1.24, 1.46, 1.68, 1.9]) {
            put(new CylinderGeometry(0.05, 0.05, 0.014, 9), GOLD, [x, y, z]);
        }
        put(new CylinderGeometry(0.085, 0.045, 0.14, 9), GOLD, [x, top + 0.03, z]);
        around(7, (angle) => {
            const at = [
                x + Math.sin(angle) * 0.08,
                top + 0.14,
                z + Math.cos(angle) * 0.08,
            ] as const;
            put(new ConeGeometry(0.018, 0.09, 4), GOLD, at);
        });
    }
    addTimber(put, BLACK, [-0.25, 1.78, z], [0.25, 1.78, z], 0.012);
    put(new SphereGeometry(0.035, 6, 4), GOLD, [0, 1.79, z]);
}

function addPilothouse(put: Put): void {
    const texas = new BoxGeometry(0.42, 0.28, 1.25);
    put(texas, WHITE, [0, 0.98, -0.1], undefined, WALL.victorian);
    put(new BoxGeometry(0.52, 0.03, 1.42), WHITE, [0, 1.13, -0.1]);
    put(new BoxGeometry(0.3, 0.3, 0.3), WHITE, [0, 1.29, 0.32], undefined, WALL.ribbon);
    put(new BoxGeometry(0.31, 0.05, 0.31), GOLD, [0, 1.19, 0.32]);
    put(new BoxGeometry(0.4, 0.03, 0.4), WHITE, [0, 1.45, 0.32]);
    // The carved crest along its roof
    for (const side of [-1, 1]) {
        for (const [out, tall] of [
            [0, 0.16],
            [-0.12, 0.1],
            [0.12, 0.1],
        ] as const) {
            const carved = new ConeGeometry(0.06, tall, 4);
            put(carved, WHITE, [side * 0.18, 1.46 + tall / 2, 0.32 + out]);
            put(carved.clone(), WHITE, [out, 1.46 + tall / 2, 0.32 + side * 0.18]);
        }
    }
}

function addPaddlewheel(put: Put): void {
    const [y, z] = [0.24, -1.58];
    around(10, (angle) => {
        const at = [0, y + Math.cos(angle) * 0.2, z + Math.sin(angle) * 0.2] as const;
        put(new BoxGeometry(0.5, 0.02, 0.09), '#8a2f28', at, (blade) => {
            blade.rotation.x = angle + Math.PI / 2;
        });
    });
    for (const x of [-0.24, 0.24]) {
        const rim = new CylinderGeometry(0.21, 0.21, 0.02, 12).rotateZ(Math.PI / 2);
        put(rim, '#a8443a', [x, y, z]);
    }
}

// The Mark Twain Riverboat, on the water.
export function markTwain(put: Put): void {
    put(prism(TWAIN_HULL, [0, 0.1], 0.93), BLACK, [0, 0, 0]);
    put(prism(grown(TWAIN_HULL, 1.02), [0.095, 0.115]), WHITE, [0, 0, 0]);
    addDeck(put, 0.13, 0.46, 1);
    addDeck(put, 0.49, 0.81, 0.98);
    addDeck(put, 0.84, 0.9, 0.97);
    for (const [y, tall, long] of [
        [0.29, 0.32, 1.9],
        [0.65, 0.3, 1.8],
    ] as const) {
        const cabin = new BoxGeometry(0.52, tall, long);
        put(cabin, WHITE, [0, y, -0.25], undefined, WALL.victorian);
        for (const z of [-0.8, -0.2, 0.4]) {
            put(new BoxGeometry(0.535, tall * 0.7, 0.1), DOORS, [0, y - 0.03, z]);
        }
    }
    addPilothouse(put);
    addStacks(put);
    addPaddlewheel(put);
    addTimber(put, WHITE, [0.1, 0.5, 1.3], [0.42, 1.15, 1.52], 0.022);
    addTimber(put, WHITE, [0, 0.84, 1.42], [0, 1.6, 1.42], 0.014);
    addTimber(put, '#d8d6cc', [0.3, 0.84, -1.2], [0.3, 1.35, -1.2], 0.03);
    addFlag(put, [0, 1.5, 1.42], ['#b03a3a', '#f0eee6'], 0.16);
}

export function addFlag(
    put: Put,
    [x, y, z]: Point,
    [first, second]: readonly [string, string],
    wide = 0.2,
): void {
    for (const [i, colour] of [first, second, first].entries()) {
        put(new BoxGeometry(wide, wide * 0.2, 0.01), colour, [x + wide / 2, y - i * wide * 0.2, z]);
    }
}

const COLUMBIA_HULL = hull([
    [0.24, -1.45],
    [0.3, -1.2],
    [0.32, -0.3],
    [0.31, 0.5],
    [0.22, 1.05],
    [0.05, 1.42],
]);
export const COLUMBIA: Berth = { x: -25.54, z: -32.43, turn: -2.228 };
const [OCHRE, MAST, TRIM] = ['#c9822e', '#b98a48', '#6fa0b8'];

function addMast(put: Put, z: number, tall: number, wide: number): void {
    put(new CylinderGeometry(0.014, 0.034, tall, 6), MAST, [0, 0.4 + tall / 2, z]);
    for (const share of [0.3, 0.55]) {
        put(new CylinderGeometry(0.038, 0.038, 0.05, 6), '#17171a', [0, 0.4 + tall * share, z]);
    }
    put(new CylinderGeometry(0.1, 0.07, 0.035, 8), TRIM, [0, 0.4 + tall * 0.44, z]);
    [0.4, 0.62, 0.82].forEach((share, i) => {
        const [y, half] = [0.4 + tall * share, wide * (1 - i * 0.24)];
        addTimber(put, MAST, [-half, y, z + 0.04], [half, y, z + 0.04], 0.024);
        // The sail, rolled up along its yard
        addTimber(
            put,
            '#ddd5bf',
            [-half * 0.8, y + 0.028, z + 0.045],
            [half * 0.8, y + 0.028, z + 0.045],
            0.034,
        );
    });
    for (const side of [-1, 1]) {
        for (const back of [-0.14, 0, 0.14]) {
            addTimber(
                put,
                '#2a2a2a',
                [side * 0.29, 0.44, z + back],
                [0, 0.4 + tall * 0.46, z],
                0.008,
            );
        }
        addTimber(
            put,
            '#2a2a2a',
            [side * 0.09, 0.4 + tall * 0.45, z],
            [0, 0.4 + tall * 0.8, z],
            0.007,
        );
    }
}

// The Sailing Ship Columbia at her moorings, with her sails furled.
export function columbia(put: Put): void {
    const strake = (low: number, high: number, share: number, colour: string, foot = 1) =>
        put(prism(grown(COLUMBIA_HULL, share), [low, high], foot), colour, [0, 0, 0]);
    strake(0, 0.17, 0.98, '#17171a', 0.86);
    strake(0.17, 0.31, 1, OCHRE, 0.985);
    strake(0.31, 0.35, 1.02, '#17171a');
    strake(0.35, 0.44, 0.99, '#2b2622');
    put(prism(grown(COLUMBIA_HULL, 0.9), [0.4, 0.452]), '#8a6f4e', [0, 0, 0]);
    for (const side of [-1, 1]) {
        for (const z of [-0.85, -0.5, -0.15, 0.2, 0.55]) {
            put(new BoxGeometry(0.02, 0.055, 0.06), '#17171a', [side * 0.316, 0.245, z]);
        }
    }
    // The red stern with its row of windows
    put(new BoxGeometry(0.54, 0.34, 0.09), '#8e1622', [0, 0.4, -1.45]);
    put(new BoxGeometry(0.44, 0.05, 0.02), GOLD, [0, 0.52, -1.5]);
    put(new BoxGeometry(0.48, 0.03, 0.02), GOLD, [0, 0.27, -1.5]);
    for (let i = -2; i <= 2; i++) {
        put(new BoxGeometry(0.062, 0.085, 0.02), '#e9e2cc', [i * 0.092, 0.4, -1.498]);
    }
    put(new BoxGeometry(0.5, 0.1, 0.4), '#2b2622', [0, 0.49, -1.2]);
    addMast(put, 0.72, 2.3, 0.52);
    addMast(put, -0.05, 2.7, 0.58);
    addMast(put, -0.8, 2, 0.42);
    addTimber(put, MAST, [0, 0.42, 1.3], [0, 0.72, 2.02], 0.032);
    const stays: readonly (readonly [Point, Point])[] = [
        [
            [0, 0.7, 1.98],
            [0, 2.2, 0.72],
        ],
        [
            [0, 0.45, 1.4],
            [0, 1.4, 0.72],
        ],
        [
            [0, 1.4, 0.72],
            [0, 2.7, -0.05],
        ],
        [
            [0, 1.5, -0.05],
            [0, 2.1, -0.8],
        ],
        [
            [0, 0.6, -1.4],
            [0, 2.1, -0.8],
        ],
    ];
    for (const [from, to] of stays) addTimber(put, '#4a443c', from, to, 0.007);
}

const CANOE_HULL = hull([
    [0.02, -0.52],
    [0.065, -0.36],
    [0.075, 0],
    [0.065, 0.36],
    [0.02, 0.52],
]);

// One of Davy Crockett's Explorer Canoes, with high curled ends and bench seats.
export function canoe(put: Put, tan = '#c69a66', rim = '#6e4426'): void {
    put(prism(CANOE_HULL, [0, 0.075], 0.8), tan, [0, 0, 0]);
    put(prism(grown(CANOE_HULL, 1.04), [0.07, 0.084]), rim, [0, 0, 0]);
    put(prism(grown(CANOE_HULL, 0.86), [0.07, 0.087]), '#5c4a3a', [0, 0, 0]);
    for (let i = -3; i <= 3; i++) {
        put(new BoxGeometry(0.11, 0.012, 0.035), '#d8bd92', [0, 0.092, i * 0.11]);
    }
    for (const end of [-1, 1]) {
        put(new CylinderGeometry(0.075, 0.075, 0.03, 8).rotateZ(Math.PI / 2), tan, [
            0,
            0.105,
            end * 0.47,
        ]);
        put(new CylinderGeometry(0.035, 0.035, 0.034, 6).rotateZ(Math.PI / 2), '#a8432e', [
            0,
            0.115,
            end * 0.48,
        ]);
    }
}

// A log raft to Tom Sawyer Island, tied up.
export function raft(put: Put): void {
    put(new BoxGeometry(0.62, 0.08, 0.78), '#6e665a', [0, 0.04, 0], undefined, WALL.logs);
    put(new BoxGeometry(0.6, 0.015, 0.76), '#8a7d68', [0, 0.085, 0]);
    for (const x of [-0.29, 0.29]) {
        for (const z of [-0.36, -0.12, 0.12, 0.36]) {
            put(new BoxGeometry(0.02, 0.14, 0.02), '#5a4c3c', [x, 0.16, z]);
        }
        put(new BoxGeometry(0.012, 0.012, 0.74), '#5a4c3c', [x, 0.225, 0]);
        put(new BoxGeometry(0.01, 0.01, 0.74), '#5a4c3c', [x, 0.15, 0]);
        put(new CylinderGeometry(0.04, 0.04, 0.1, 7), '#7a5a3c', [x * 0.75, 0.14, 0.3]);
    }
    addTimber(put, '#5a4c3c', [0, 0.09, -0.28], [0, 0.85, -0.28], 0.024);
    put(new BoxGeometry(0.22, 0.14, 0.01), '#1c1c1e', [0.12, 0.76, -0.28]);
}

// A keelboat with a plank house on its deck.
export function keelboat(put: Put): void {
    const outline = hull([
        [0.09, -0.42],
        [0.14, -0.2],
        [0.14, 0.2],
        [0.03, 0.44],
    ]);
    put(prism(outline, [0, 0.09], 0.85), '#6e6248', [0, 0, 0]);
    put(new BoxGeometry(0.2, 0.12, 0.4), '#7d7055', [0, 0.15, -0.04], undefined, WALL.planks);
    put(wedge(0.25, 0.05, 0.44), '#8a7d62', [0, 0.21, -0.04]);
}

export const CANOES: readonly Berth[] = [
    { x: -29, z: -38.66, turn: -2.13 },
    { x: -28.05, z: -38.04, turn: -2.13 },
];
export const RAFTS: readonly Berth[] = [
    { x: -22.95, z: -29.42, turn: 0.75 },
    { x: -21.86, z: -31.05, turn: 0.35 },
];
export const KEELBOAT: Berth = { x: -30.95, z: -45.6, turn: 0.1 };

const outlineAt = (berth: Berth, outline: readonly Spot[]): Flat => placed(berth, outline);
const RAFT_OUTLINE: readonly Spot[] = [
    [-0.31, -0.39],
    [0.31, -0.39],
    [0.31, 0.39],
    [-0.31, 0.39],
];

// The water that each boat lies on.
export function boatOutlines(): readonly (readonly [name: string, outline: Flat])[] {
    return [
        ['the Mark Twain', outlineAt(TWAIN, TWAIN_HULL)],
        ['the Columbia', outlineAt(COLUMBIA, COLUMBIA_HULL)],
        ...CANOES.map((berth) => ['a canoe', outlineAt(berth, CANOE_HULL)] as const),
        ...RAFTS.map((berth) => ['a raft', outlineAt(berth, RAFT_OUTLINE)] as const),
        ['the keelboat', outlineAt(KEELBOAT, grown(RAFT_OUTLINE, 0.6))],
    ];
}

const WATERLINE = 0.025;

export function addBoats(pieces: Pieces): void {
    const afloat = ({ x, z, turn }: Berth) => pieces.group(x, z, 1, { turn, base: WATERLINE });
    markTwain(afloat(TWAIN));
    columbia(afloat(COLUMBIA));
    CANOES.forEach((berth) => canoe(afloat(berth)));
    RAFTS.forEach((berth) => raft(afloat(berth)));
    keelboat(afloat(KEELBOAT));
}
