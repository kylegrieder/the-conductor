import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band, wedge } from './shapes';
import type { Line, Point } from './timber';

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
    { colour: '#a8cfe0', crest: [1.5, 1.44], roll: 0.09, pace: 1 },
    { colour: '#b9ddb0', crest: [1.34, 1.3], roll: 0.14, pace: 0.8 },
    { colour: '#c9d98a', crest: [1.1, 1.04], roll: 0.14, pace: 0.95 },
    { colour: '#8fc07a', crest: [0.84, 0.78], roll: 0.13, pace: 0.7 },
    { colour: '#7ab06a', crest: [0.52, 0.48], roll: 0.1, pace: 0.9 },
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
    for (const [x, y, colour, roof] of [
        [1.05, 0.95, '#f3d9a0', '#c0573a'],
        [2.35, 1.12, '#e8c8d8', '#7a62b0'],
        [8.9, 0.98, '#b7a8d8', '#8a4f9a'],
        [9.5, 0.86, '#f4e6b0', '#c8403a'],
    ] as const) {
        put(new BoxGeometry(0.17, 0.15, 0.03), colour, [x, y, WALL.z + 0.12]);
        put(wedge(0.23, 0.12, 0.03), roof, [x, y + 0.07, WALL.z + 0.12]);
    }
}

// The swirled green hills behind Mickey's house, each as wide, deep and high as given.
const MOUNDS = [
    [-5.75, -73.02, 0.62, 0.5, 1.15],
    [-4.95, -73.05, 0.8, 0.52, 1.5],
    [-3.95, -73.1, 0.95, 0.46, 1.86],
    [-3, -73.05, 0.8, 0.5, 1.58],
    [-2.2, -73.08, 0.7, 0.48, 1.36],
    [-1.5, -73.12, 0.55, 0.4, 0.98],
] as const;

function addMounds(put: Put): void {
    MOUNDS.forEach(([x, z, wide, deep, tall], i) => {
        const hill = new SphereGeometry(1, 11, 6, i, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
        const position = hill.getAttribute('position');
        for (let k = 0; k < position.count; k++) {
            const [px, py, pz] = [position.getX(k), position.getY(k), position.getZ(k)];
            const swirl = 1 + 0.08 * Math.sin(py * 14 + px * 4 + i);
            position.setXYZ(k, px * swirl, py, pz * swirl);
        }
        hill.scale(wide, tall, deep).computeVertexNormals();
        put(hill, i % 2 ? '#a9c27a' : '#9dba74', [x, 0, z]);
        // Darker folds, like the rings of a swirl
        for (const share of [0.42, 0.7]) {
            const out = Math.sqrt(1 - share ** 2) + 0.05;
            const fold = new CylinderGeometry(out, out + 0.05, 0.05, 11, 1, true);
            put(fold.scale(wide, 1, deep), '#7e9c55', [x, tall * share, z]);
        }
    });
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
// The land's name in white blocks, on a line that rises and falls with the hills.
const LETTERS = [T, O, O, N, T, O, W, N];

function addLetters(pieces: Pieces): void {
    LETTERS.forEach((strokes, i) => {
        const x = -5.05 + i * 0.39;
        const y = 1.12 + 0.06 * Math.sin(i * 0.9 + 0.4);
        const put = pieces.group(x, -72.62 + 0.03 * Math.sin(i), 1, { base: y });
        const sway = (i % 2 ? 1 : -1) * 0.07;
        strokes?.forEach(([sx, sy, width, height, lean = 0]) => {
            put(new BoxGeometry(width, height, 0.09), '#fdfdfb', [sx, sy, 0], (block) => {
                block.rotation.z = lean + sway;
            });
        });
    });
}

function addBallTrees(put: Put): void {
    for (const [x, z, base, lean] of [
        [-5.25, -73, 1.44, 0.12],
        [-4.35, -73.05, 1.7, -0.1],
        [-3.4, -73.05, 1.7, 0.14],
        [-2.25, -73.05, 1.32, -0.12],
    ] as const) {
        put(new CylinderGeometry(0.014, 0.022, 0.3, 5), '#7a5a3c', [x, base + 0.13, z], (trunk) => {
            trunk.rotation.z = -lean;
        });
        for (const [dx, dy, size] of [
            [lean, 0.32, 0.075],
            [lean - 0.12, 0.24, 0.055],
            [lean + 0.11, 0.22, 0.05],
        ] as const) {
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
    addMounds(put);
    addLetters(pieces);
    addBallTrees(put);
}

export const hillFootprints = (): readonly Flat[] =>
    MOUNDS.map(([x, z, wide]) => circle(x, z, wide * 0.8));
