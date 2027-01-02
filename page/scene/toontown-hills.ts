import { BoxGeometry, DodecahedronGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band, wedge } from './shapes';
import { addTimber, type Line, type Point } from './timber';
import { addMuralHills } from './toontown-mural';

// The south wall of Runaway Railway's building, painted as hills under far mountains.
const WALL = { z: -73.57, west: -6.15, east: 10.75 } as const;

interface Range {
    readonly colour: string;
    // How high its crest stands in the west and in the east, and how much it rolls.
    readonly crest: readonly [west: number, east: number];
    readonly roll: number;
    readonly pace: number;
}
const RANGES: readonly Range[] = [
    { colour: '#f2eef4', crest: [1.96, 1.86], roll: 0.08, pace: 2.1 },
    { colour: '#cdb8de', crest: [1.84, 1.74], roll: 0.09, pace: 1.7 },
    { colour: '#b7a8d8', crest: [1.68, 1.6], roll: 0.08, pace: 1.3 },
    { colour: '#8fbccb', crest: [1.5, 1.44], roll: 0.09, pace: 1 },
    { colour: '#93c6a2', crest: [1.34, 1.3], roll: 0.14, pace: 0.8 },
    { colour: '#aac878', crest: [1.1, 1.04], roll: 0.14, pace: 0.95 },
    { colour: '#7fb676', crest: [0.84, 0.78], roll: 0.13, pace: 0.7 },
    { colour: '#6aa565', crest: [0.52, 0.48], roll: 0.1, pace: 0.9 },
];

const crestAt = ({ crest: [west, east], roll, pace }: Range, x: number, order: number): number => {
    const share = (x - WALL.west) / (WALL.east - WALL.west);
    const wave = Math.sin(x * pace + order * 2.3) + 0.4 * Math.sin(x * pace * 2.7 + order);
    return west + (east - west) * share + roll * wave;
};

function addPaintedWall(put: Put): void {
    const steps = 56;
    const across = Array.from(
        { length: steps + 1 },
        (_, i) => WALL.west + ((WALL.east - WALL.west) * i) / steps,
    );
    RANGES.forEach((range, order) => {
        const z = WALL.z + order * 0.014;
        const top: Line = across.map((x): Point => [x, crestAt(range, x, order), z]);
        // Each range is only painted down to where the next one hides it
        const next = RANGES[order + 1];
        const low = (x: number) => (next ? crestAt(next, x, order + 1) - 0.12 : 0);
        const foot: Line = across.map((x): Point => [x, low(x), z]);
        put(band(foot, top), range.colour, [0, 0, 0]);
        if (order === 0) {
            const back: Line = across.map((x): Point => [x, 0, z - 0.02]);
            const behind: Line = top.map(([x, y]): Point => [x, y, z - 0.02]);
            put(band(behind, back), '#dcdad3', [0, 0, 0]);
        }
    });
    addMuralHills(put, WALL.z);
    for (const [x, y, colour, roof] of [
        [1.05, 0.95, '#f3d9a0', '#c0573a'],
        [2.1, 0.98, '#e8c8d8', '#7a62b0'],
        [8.9, 0.98, '#b7a8d8', '#8a4f9a'],
        [9.5, 0.86, '#f4e6b0', '#c8403a'],
    ] as const) {
        put(new BoxGeometry(0.17, 0.15, 0.14), colour, [x, y, WALL.z + 0.175]);
        put(wedge(0.23, 0.12, 0.15), roof, [x, y + 0.07, WALL.z + 0.175]);
    }
}

// One hill round two sides of Mickey's garden, by the height survey: where its back stands, how
// high its crest is there, and how far and which way its slope runs down to the houses.
const RIDGE = [
    [-3.2, -72.78, 1.5, 0.95, 0.1],
    [-3.2, -72.5, 1.78, 1.02, 0],
    [-3.2, -72.22, 1.6, 0.98, 0.05],
    [-3.2, -71.94, 1.7, 0.96, 0],
    [-3.2, -71.66, 1.46, 0.86, 0.04],
    [-3.2, -71.38, 1.5, 0.8, 0.2],
    [-3.2, -71.12, 1.2, 0.68, 0.45],
    [-3.24, -70.9, 1.22, 0.56, 0.8],
    [-3.5, -70.86, 1, 0.46, 1.4],
    [-3.8, -70.85, 1.12, 0.46, 1.57],
    [-4.12, -70.85, 0.92, 0.44, 1.57],
    [-4.45, -70.85, 1.08, 0.48, 1.57],
    [-4.78, -70.85, 0.94, 0.5, 1.5],
    [-5.1, -70.85, 1.16, 0.64, 1.3],
    [-5.42, -70.85, 1.06, 0.74, 0.95],
    [-5.56, -70.62, 1.14, 0.62, 0.62],
    [-5.56, -70.28, 0.94, 0.5, 0.1],
    [-5.56, -69.94, 1.06, 0.46, 0],
    [-5.56, -69.6, 0.86, 0.38, 0],
    [-5.56, -69.26, 0.96, 0.36, 0],
    [-5.56, -68.92, 0.78, 0.3, 0],
    [-5.56, -68.58, 0.88, 0.3, 0],
    [-5.56, -68.24, 0.7, 0.26, 0],
    [-5.56, -67.9, 0.8, 0.26, 0],
    [-5.56, -67.56, 0.64, 0.24, 0],
    [-5.56, -67.22, 0.72, 0.24, 0],
    [-5.56, -66.95, 0.4, 0.18, 0],
] as const;
const [ROWS, ROUND] = [7, 0.62];
const SLOPES = ['#a9be7e', '#93ad70', '#a3b97a', '#86a162'] as const;

const onSlope = ([x, z, crest, out, way]: (typeof RIDGE)[number], share: number): Point => [
    x + Math.cos(way) * out * share,
    crest * Math.cos((share * Math.PI) / 2) ** ROUND,
    z + Math.sin(way) * out * share,
];

// The flat-roofed rooms behind them, where Mickey meets his guests.
const ROOMS = [
    [-4.38, -72.37, 2.34, 0.84, 1.12],
    [-4.38, -71.4, 2.34, 1.1, 0.93],
] as const;
const ROOF_UNITS = [
    [-4.3, -72.45, 0.5, 0.3, 1.12],
    [-5.1, -71.72, 0.42, 0.34, 0.93],
    [-4.1, -71.5, 0.8, 0.2, 0.93],
    [-4.75, -71.15, 0.6, 0.22, 0.93],
    [-3.55, -71.2, 0.3, 0.4, 0.93],
] as const;

function addRooms(put: Put): void {
    for (const [x, z, wide, deep, tall] of ROOMS) {
        put(new BoxGeometry(wide, tall, deep), '#cbc5b4', [x, tall / 2, z]);
        put(new BoxGeometry(wide + 0.04, 0.05, deep + 0.04), '#d8d4c8', [x, tall, z]);
    }
    for (const [x, z, wide, deep, roof] of ROOF_UNITS)
        put(new BoxGeometry(wide, 0.14, deep), '#b9bab4', [x, roof + 0.08, z]);
}

// Blue boulders that break out of the grass at the foot of the hills.
const BOULDERS = [
    [-4.95, -69.98, 0.2],
    [-4.72, -70.2, 0.17],
    [-4.35, -70.3, 0.18],
    [-3.95, -70.3, 0.14],
    [-3.55, -70.36, 0.16],
    [-3.1, -70.42, 0.13],
    [-1.72, -72.5, 0.22],
    [-1.4, -72.62, 0.18],
    [-1.12, -72.55, 0.14],
    [-0.72, -72.66, 0.17],
    [-0.35, -72.7, 0.13],
    [-5.05, -69.35, 0.15],
    [-5.22, -67.75, 0.14],
    [-5.15, -70.12, 0.27],
    [-4.55, -70.12, 0.25],
    [-3.72, -70.14, 0.22],
    [-3.3, -70.26, 0.2],
    [-5.2, -68.9, 0.22],
    [-5.24, -68.35, 0.19],
    [-1.95, -72.72, 0.24],
    [-0.9, -72.85, 0.24],
    [-0.1, -72.85, 0.2],
    [0.25, -72.75, 0.17],
] as const;

function addRidge(put: Put): void {
    const row = (share: number): Line => RIDGE.map((station) => onSlope(station, share));
    const [rows, foot] = [
        Array.from({ length: ROWS + 1 }, (_, i) => row(i / ROWS)),
        RIDGE.map(([x, z]): Point => [x, 0, z]),
    ];
    rows.slice(1).forEach((lower, i) => {
        const upper = rows[i];
        // Rings of light and shade, like the swirls painted on the real one
        if (upper) put(band(upper, lower), SLOPES[i % 4] ?? SLOPES[0], [0, 0, 0]);
    });
    if (rows[0]) put(band(foot, rows[0]), '#cbc5b4', [0, 0, 0]);
    // Its north end is cut off flat at the service road
    const cut = rows.flatMap(([first]) => (first ? [first] : []));
    const under = cut.map(([x, , z]): Point => [x, 0, z]);
    put(band(cut, under), SLOPES[3], [0, 0, 0]);
    BOULDERS.forEach(([x, z, size], i) =>
        put(new DodecahedronGeometry(size), i % 2 ? '#7f9fb8' : '#93afc2', [x, size * 0.6, z]),
    );
}

type Stroke = readonly [x: number, y: number, width: number, height: number, lean?: number];
const [T, O, N, W]: readonly (readonly Stroke[])[] = [
    [
        [0, 0.11, 0.24, 0.075],
        [0, -0.03, 0.08, 0.24],
    ],
    [
        [-0.085, 0, 0.075, 0.2],
        [0.085, 0, 0.075, 0.2],
        [0, 0.115, 0.17, 0.07],
        [0, -0.115, 0.17, 0.07],
    ],
    [
        [-0.09, 0, 0.07, 0.3],
        [0.09, 0, 0.07, 0.3],
        [0, 0, 0.07, 0.3, 0.55],
    ],
    [
        [-0.12, 0, 0.065, 0.3, 0.2],
        [-0.045, -0.03, 0.06, 0.22, -0.25],
        [0.045, -0.03, 0.06, 0.22, 0.25],
        [0.12, 0, 0.065, 0.3, -0.2],
    ],
];
// The land's name in white blocks, which rises and falls across the side that faces the houses.
const LETTERS = [T, O, O, N, T, O, W, N];
const NAME = { x: -2.42, z: -71.98, turn: 1.45 } as const;

function addLetters(pieces: Pieces): void {
    LETTERS.forEach((strokes, i) => {
        const [x = 0, z = 0] = placed(NAME, [[(i - 3.5) * 0.185, 0]]);
        const y = 0.98 + 0.04 * Math.sin(i * 0.9 + 0.4);
        const put = pieces.group(x, z, 0.52, { base: y, turn: NAME.turn });
        const sway = (i % 2 ? 1 : -1) * 0.07;
        strokes?.forEach(([sx, sy, width, height, lean = 0]) => {
            // Deep enough to reach back into the slope
            put(new BoxGeometry(width, height, 0.5), '#fdfdfb', [sx, sy, -0.22], (block) => {
                block.rotation.z = lean + sway;
            });
        });
    });
}

function addBallTrees(put: Put): void {
    for (const [x, z, base, lean] of [
        [-3.08, -72.5, 1.7, 0.12],
        [-3.05, -72.08, 1.58, -0.1],
        [-3.08, -71.8, 1.46, 0.14],
        [-3.05, -71.36, 1.42, -0.12],
        [-4.45, -70.78, 1.02, 0.1],
    ] as const) {
        const fork: Point = [x + lean * 0.5, base + 0.14, z];
        addTimber(put, '#7a5a3c', [x, base - 0.05, z], [x + lean * 0.6, base + 0.17, z], 0.034);
        for (const [dx, dy, size] of [
            [lean, 0.32, 0.075],
            [lean - 0.12, 0.24, 0.055],
            [lean + 0.11, 0.22, 0.05],
        ] as const) {
            addTimber(put, '#7a5a3c', fork, [x + dx, base + dy, z], 0.022);
            put(new SphereGeometry(size, 8, 6), '#3f8f90', [x + dx, base + dy, z]);
            around(3, (angle) => {
                const spot = [
                    x + dx + Math.sin(angle) * size * 0.8,
                    base + dy + size * 0.35,
                    z + Math.cos(angle) * size * 0.8,
                ] as const;
                put(new BoxGeometry(0.025, 0.025, 0.025), '#c8403a', spot);
            });
        }
    }
}

export function addToontownHills(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addPaintedWall(put);
    addRooms(put);
    addRidge(put);
    addLetters(pieces);
    addBallTrees(put);
}

export const hillFootprints = (): readonly Flat[] => [
    ...RIDGE.slice(1).map((station, i) => {
        const before = RIDGE[i] ?? station;
        return [
            ...[station[0], station[1], before[0], before[1]],
            ...[onSlope(before, 1), onSlope(station, 1)].flatMap(([x, , z]) => [x, z]),
        ];
    }),
    ...ROOMS.map(([x, z, wide, deep]) =>
        placed({ x, z, turn: 0 }, [
            [-wide / 2, -deep / 2],
            [wide / 2, -deep / 2],
            [wide / 2, deep / 2],
            [-wide / 2, deep / 2],
        ]),
    ),
    ...BOULDERS.map(([x, z, size]) => circle(x, z, size)),
];
