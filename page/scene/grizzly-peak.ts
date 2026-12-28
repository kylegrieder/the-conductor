import { BoxGeometry, ConeGeometry, SphereGeometry, Vector3 } from 'three';

import type { Put } from './pieces';
import { carved, type RockPaint } from './rock-shapes';
import { addTimber, type Point } from './timber';

export const GRANITE: RockPaint = {
    side: '#b0a99d',
    ledge: '#c6c0b4',
    shade: '#777066',
    streaks: ['#b0a99d', '#a69f93', '#b9b2a6', '#ada18f'],
};
const DARK = '#4a443c';
// Which way the bear looks, which photographs only suggest.
export const FACING = -0.5;

interface Slice {
    // How far along its axis it is, how far aside, and its half widths across and in depth.
    readonly up: number;
    readonly ahead: number;
    readonly wide: number;
    readonly deep: number;
}
interface Loft {
    readonly slices: readonly Slice[];
    readonly sides: number;
    readonly seed: number;
    readonly rough: number;
    // Where it starts, and how far it leans forward from upright.
    readonly from?: readonly [x: number, y: number, z: number];
    readonly lean?: number;
}

const noise = (seed: number, i: number) => {
    const value = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return value - Math.floor(value);
};

// Upright slabs of granite through slices of the given sizes.
function addLoft(put: Put, { slices, sides, seed, rough, from = [0, 0, 0], lean = 0 }: Loft): void {
    const [x, y, z] = from;
    const place = (point: Vector3) => {
        const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
        const [up, ahead] = [point.y, point.z];
        return new Vector3(x + point.x, y + up * cos - ahead * sin, z + up * sin + ahead * cos);
    };
    const rings = slices.map(({ up, ahead, wide, deep }, level) =>
        Array.from({ length: sides }, (_, i) => {
            const angle = (i / sides) * Math.PI * 2;
            // The corners drawn in change with each slice, which breaks the rock into facets
            const drawnIn = (i + level) % 2 ? rough : 0;
            const ridge = 1 - drawnIn - rough * 1.1 * noise(seed + level * 1.9, i);
            return place(
                new Vector3(
                    Math.sin(angle) * wide * ridge,
                    up,
                    ahead + Math.cos(angle) * deep * ridge,
                ),
            );
        }),
    );
    const last = slices.at(-1);
    const top = place(new Vector3(0, (last?.up ?? 0) + 0.02, last?.ahead ?? 0));
    put(carved(rings, top, seed, GRANITE), 'painted', [0, 0, 0]);
}

const slice = (up: number, ahead: number, wide: number, deep: number): Slice => ({
    up,
    ahead,
    wide,
    deep,
});

// The bear's steep chest and hunched shoulders, and its back, which slopes down behind them.
function addBody(put: Put): void {
    addLoft(put, {
        sides: 16,
        seed: 3.1,
        rough: 0.1,
        slices: [
            slice(0, -0.1, 1.6, 1.4),
            slice(0.8, -0.05, 1.3, 1.12),
            slice(1.5, 0, 1.08, 0.96),
            slice(2.1, 0.03, 0.92, 0.84),
            slice(2.6, 0.02, 0.74, 0.7),
            slice(2.95, -0.04, 0.48, 0.48),
        ],
    });
    addLoft(put, {
        sides: 14,
        seed: 7.7,
        rough: 0.1,
        from: [0, 0, -1],
        slices: [
            slice(0, 0, 1.2, 1),
            slice(0.75, 0.02, 1.02, 0.86),
            slice(1.35, 0.06, 0.82, 0.7),
            slice(1.85, 0.12, 0.56, 0.5),
            slice(2.1, 0.18, 0.28, 0.26),
        ],
    });
}

// The head juts out from the shoulders, with its muzzle raised and its jaw open.
function addHead(put: Put): void {
    addLoft(put, {
        sides: 10,
        seed: 5.3,
        rough: 0.07,
        from: [0, 2.74, 0.35],
        lean: 1.3,
        slices: [
            slice(-0.1, 0, 0.44, 0.38),
            slice(0.28, -0.02, 0.4, 0.33),
            slice(0.5, 0, 0.28, 0.21),
            slice(0.86, -0.02, 0.2, 0.13),
            slice(0.98, -0.03, 0.12, 0.08),
        ],
    });
    addLoft(put, {
        sides: 8,
        seed: 9.1,
        rough: 0.08,
        from: [0, 2.44, 0.5],
        lean: 1.62,
        slices: [
            slice(0, 0, 0.24, 0.16),
            slice(0.36, 0, 0.17, 0.08),
            slice(0.6, -0.02, 0.09, 0.05),
        ],
    });
    // The dark of the open mouth, the nose and the eyes
    put(new BoxGeometry(0.26, 0.2, 0.36), DARK, [0, 2.62, 0.86], (mouth) => {
        mouth.rotation.x = -0.1;
    });
    put(new SphereGeometry(0.09, 7, 5), DARK, [0, 3.05, 1.32]);
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.13, 0.28, 5), GRANITE.side, [side * 0.3, 3.2, 0.42]);
        put(new SphereGeometry(0.05, 6, 4), DARK, [side * 0.27, 3.04, 0.8]);
    }
}

// Pointed rocks that lean against the bear, clear of the river's tunnels.
function addShoulders(put: Put): void {
    const rocks = [
        { from: [-1.15, 0, 0.5], size: 0.6, top: 1.2, seed: 4.4 },
        { from: [-0.95, 0, -1], size: 0.6, top: 1.35, seed: 8.6 },
    ] as const;
    for (const { from, size, top, seed } of rocks) {
        addLoft(put, {
            sides: 10,
            seed,
            rough: 0.16,
            from,
            slices: [
                slice(0, 0, size, size),
                slice(top * 0.45, 0.02, size * 0.72, size * 0.7),
                slice(top * 0.8, 0.05, size * 0.38, size * 0.36),
                slice(top, 0.08, size * 0.12, size * 0.12),
            ],
        });
    }
}

// Bear Claw Fall, down the open side of the mountain and into the river between its tunnels.
function addFall(put: Put): void {
    const step = (reach: number, y: number, aside = 0): Point => [
        Math.sin(1.45) * reach + Math.cos(1.45) * aside,
        y,
        Math.cos(1.45) * reach - Math.sin(1.45) * aside,
    ];
    const run = (colour: string, width: number, proud: number, aside = 0) => {
        const [top, ledge, foot] = [
            step(0.86 + proud, 1.8, aside * 0.6),
            step(1.03 + proud, 1.4, aside),
            step(1.27 + proud, 0.75, aside * 1.3),
        ];
        addTimber(put, colour, top, ledge, width * 0.8, 0.1);
        addTimber(put, colour, ledge, foot, width, 0.1);
    };
    run('#8fc4c6', 0.24, 0);
    for (const [aside, width] of [
        [-0.08, 0.05],
        [0.01, 0.07],
        [0.09, 0.04],
    ] as const) {
        run('#e4f1ee', width, 0.012, aside);
    }
    for (const [aside, size] of [
        [-0.1, 0.09],
        [0, 0.12],
        [0.11, 0.08],
    ] as const) {
        put(new SphereGeometry(size, 7, 4), '#eef6f4', step(1.32, 0.75, aside), (foam) => {
            foam.scale.y = 0.45;
        });
    }
}

// Grizzly Peak, whose summit is a bear that rears up with its mouth open.
export function addGrizzlyPeak(put: Put): void {
    addBody(put);
    addHead(put);
    addShoulders(put);
    addFall(put);
}
