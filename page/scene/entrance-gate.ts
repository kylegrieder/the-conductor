import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { addLetter } from './block-letters';
import { addBlockHouse } from './flat-roofs';
import { addNeon } from './neon';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { band } from './shapes';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];
type Profile = readonly (readonly [z: number, y: number])[];

const [AQUA, PALE, DEEP] = ['#7db5ac', '#a9cfc6', '#4f8f89'];
const [WHITE, GRILLE, RED] = ['#edefe8', '#1f5f58', '#b8322c'];
const ROOF = '#cbd3cb';

// The canopy, bowed out towards the Esplanade and round at both ends.
const CANOPY: readonly Spot[] = [
    [-2.68, 4.1],
    [-2.66, 3.9],
    [-2.58, 3.8],
    [-2.3, 3.68],
    [-1.74, 3.57],
    [-1.2, 3.47],
    [-0.59, 3.4],
    [0.13, 3.34],
    [0.72, 3.36],
    [1.32, 3.44],
    [1.98, 3.51],
    [2.41, 3.6],
    [2.79, 3.7],
    [2.95, 3.79],
    [3, 3.95],
    [2.99, 4.24],
    [2.92, 4.35],
    [1.5, 4.36],
    [-0.9, 4.33],
    [-2.55, 4.31],
    [-2.66, 4.22],
];
const [UNDER, TOP] = [0.37, 0.46];
const FINS = [-1.155, -0.245, 0.635, 1.55];
const FIN_TOP = 1.02;
const [NOSE, POLE] = [3.76, 3.7];

// Between the posts are the lanes that guests walk through.
const POSTS = [-2.42, -1.98, -1.55, -1.1, -0.66, -0.22, 0.22, 0.66, 1.1, 1.55, 1.98, 2.42, 2.82];
const GATE_LINE = 3.92;
export const GATE_LANES = POSTS.slice(1).map((x, i) => (x + (POSTS[i] ?? x)) / 2);

const middleOf = (outline: readonly Spot[]): Spot => {
    const sum = outline.reduce(([a, b], [x, z]): Spot => [a + x, b + z], [0, 0]);
    return [sum[0] / outline.length, sum[1] / outline.length];
};
// The same shape drawn in towards its middle by a fixed amount.
const drawnIn = (outline: readonly Spot[], by: number): readonly Spot[] => {
    const [cx, cz] = middleOf(outline);
    return outline.map(([x, z]) => [
        x - Math.sign(x - cx) * Math.min(by, Math.abs(x - cx)),
        z - Math.sign(z - cz) * Math.min(by, Math.abs(z - cz)),
    ]);
};

function addCanopy(put: Put): void {
    addBlockHouse(put, { outline: CANOPY, from: UNDER, high: TOP, wall: PALE, roof: ROOF });
    // Its underside, which people see from the lanes
    const inner = drawnIn(CANOPY, 0.02);
    addBlockHouse(put, { outline: inner, from: UNDER, high: UNDER, wall: AQUA, roof: '#d7e3dc' });
    const parapet = drawnIn(CANOPY, 0.17);
    addBlockHouse(put, {
        outline: parapet,
        from: TOP,
        high: 0.53,
        wall: DEEP,
        roof: ROOF,
        rim: WHITE,
    });
}

// A quarter-round tower that steps down behind through two wings, seen from the side.
const TOWER: Profile = [
    [NOSE, FIN_TOP],
    [3.86, FIN_TOP - 0.01],
    [3.93, FIN_TOP - 0.06],
    [3.985, FIN_TOP - 0.15],
    [4.01, FIN_TOP - 0.27],
    [4.01, 0.46],
];
const WINGS: readonly Profile[] = [
    [
        [4.0, 0.84],
        [4.07, 0.82],
        [4.11, 0.76],
        [4.12, 0.46],
    ],
    [
        [4.1, 0.71],
        [4.18, 0.69],
        [4.22, 0.62],
        [4.23, 0.46],
    ],
];

// A flat plate of some thickness, standing up along z, with a coloured edge.
function addPlate(put: Put, x: number, half: number, profile: Profile, front: number): void {
    const at = (side: number, out = 0) =>
        profile.map(([z, y]) => [x + side * (half + out), y + out, z + out]);
    const foot = (side: number) => profile.map(([, y]) => [x + side * half, y, front]);
    put(band(at(1), foot(1)), AQUA, [0, 0, 0]);
    put(band(foot(-1), at(-1)), AQUA, [0, 0, 0]);
    // The white edge stands a little proud of the plate on both sides
    const lip = (side: number) => profile.map(([z, y]) => [x + side * (half + 0.012), y, z]);
    const inside = (side: number) =>
        profile.map(([z, y]) => [x + side * (half + 0.012), y - 0.025, z - 0.022]);
    put(band(at(-1, 0.012), at(1, 0.012)), WHITE, [0, 0, 0]);
    put(band(at(1, 0.012), lip(1)), WHITE, [0, 0, 0]);
    put(band(lip(1), inside(1)), WHITE, [0, 0, 0]);
    put(band(lip(-1), at(-1, 0.012)), WHITE, [0, 0, 0]);
    put(band(inside(-1), lip(-1)), WHITE, [0, 0, 0]);
}

function addFin(put: Put, x: number): void {
    const half = 0.075;
    addPlate(put, x, half, TOWER, NOSE);
    // The rounded front of the tower, with four ledges that wrap round its flagpole
    const nose = (radius: number, height: number) =>
        new CylinderGeometry(radius, radius, height, 10, 1, false, Math.PI / 2, Math.PI);
    put(nose(half, FIN_TOP - TOP), AQUA, [x, (FIN_TOP + TOP) / 2, NOSE]);
    put(new BoxGeometry(half * 2.3, 0.02, 0.18), WHITE, [x, FIN_TOP + 0.006, NOSE + 0.015]);
    for (const y of [0.53, 0.6, 0.67, 0.74]) {
        put(nose(half + 0.045, 0.02), WHITE, [x, y, NOSE]);
        put(new BoxGeometry(half * 2.3, 0.018, 0.25), WHITE, [x, y, NOSE + 0.125]);
    }
    WINGS.forEach((wing, i) => {
        addPlate(put, x, 0.06 - i * 0.012, wing, 3.98);
        for (const y of [0.53, 0.6, 0.67, 0.74].slice(0, 3 - i)) {
            const wide = 2 * (0.068 - i * 0.012);
            put(new BoxGeometry(wide, 0.016, 0.11), WHITE, [x, y, 4.06 + i * 0.11]);
        }
    });
    // Tubes of cool light along the top edge of the tower and of each wing
    for (const line of [TOWER, ...WINGS])
        addNeon(
            put,
            '#bfe8ff',
            line.map(([z, y]) => [x, y + 0.016, z + 0.012]),
            0.022,
        );
    addFlag(put, x);
}

function addFlag(put: Put, x: number): void {
    const top = 1.62;
    put(new CylinderGeometry(0.011, 0.015, top - TOP, 6), WHITE, [x, (top + TOP) / 2, POLE]);
    put(new SphereGeometry(0.022, 8, 6), '#8f8a78', [x, top + 0.015, POLE]);
    const cloth = [
        [x, 1.58, POLE],
        [x + 0.12, 1.565, POLE - 0.012],
        [x + 0.27, 1.525, POLE],
    ];
    const hem = [
        [x, 1.49, POLE],
        [x + 0.12, 1.502, POLE - 0.012],
        [x + 0.27, 1.523, POLE],
    ];
    put(band(cloth, hem), RED, [0, 0, 0]);
}

// How far north the canopy's edge is at some point along it.
function edgeAt(x: number): number {
    const front = CANOPY.slice(1, 15);
    const i = front.findIndex(([px]) => px >= x);
    const [a, b] = [front[i - 1], front[i]];
    if (!a || !b) return 3.8;
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}

const NAME = 'CALIFORNIA ADVENTURE';
const SPACING = 0.236;

function addName(pieces: Pieces): void {
    [...NAME].forEach((letter, i) => {
        // Read from the Esplanade, so it runs from east to west
        const x = 0.16 + ((NAME.length - 1) / 2 - i) * SPACING;
        const lean = (edgeAt(x + 0.1) - edgeAt(x - 0.1)) / 0.2;
        const put = pieces.group(x, edgeAt(x) + 0.05, 1, { turn: Math.PI - Math.atan(lean) });
        addLetter(put, letter, TOP + 0.005, {
            colour: '#e0402f',
            height: 0.15,
            thick: 0.034,
            glow: true,
        });
    });
}

// Open gates: a post, a turnstile behind it and one leaf folded back along each lane.
function addGates(put: Put): void {
    for (const x of POSTS) {
        put(new CylinderGeometry(0.018, 0.018, UNDER, 6), GRILLE, [x, UNDER / 2, GATE_LINE]);
        put(new BoxGeometry(0.018, 0.018, 0.26), GRILLE, [x, 0.3, GATE_LINE - 0.13]);
        put(new BoxGeometry(0.018, 0.07, 0.26), GRILLE, [x, 0.05, GATE_LINE - 0.13]);
        for (let bar = 1; bar <= 5; bar++) {
            const at = [x, 0.19, GATE_LINE - bar * 0.05] as const;
            put(new BoxGeometry(0.009, 0.22, 0.009), GRILLE, at);
        }
        put(new BoxGeometry(0.045, 0.1, 0.24), '#c9d2cc', [x, 0.05, 4.13]);
        put(new BoxGeometry(0.055, 0.012, 0.26), DEEP, [x, 0.106, 4.13]);
    }
    addTimber(put, GRILLE, [-2.42, 0.345, GATE_LINE], [2.82, 0.345, GATE_LINE], 0.03, 0.05);
    for (const x of [-2.5, 2.86]) {
        put(new CylinderGeometry(0.07, 0.07, UNDER, 10), DEEP, [x, UNDER / 2, 4.12]);
    }
}

export function addEntranceGate(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addCanopy(put);
    const edge = CANOPY.slice(0, 16).map(([x, z]) => [x, UNDER + 0.03, z - 0.008] as const);
    addNeon(put, '#9fe6e0', edge, 0.02);
    FINS.forEach((x) => addFin(put, x));
    addName(pieces);
    addGates(put);
}

export const gateFootprints = (): readonly Flat[] => [
    ...POSTS.map((x) =>
        placed({ x, z: 0, turn: 0 }, [
            [-0.03, GATE_LINE - 0.28],
            [0.03, GATE_LINE - 0.28],
            [0.03, 4.27],
            [-0.03, 4.27],
        ]),
    ),
    ...[-2.5, 2.86].map((x) => circle(x, 4.12, 0.08)),
];
export const gateRoofs = (): readonly Flat[] => [CANOPY.flat()];
