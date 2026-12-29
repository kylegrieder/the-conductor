import {
    BoxGeometry,
    CircleGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TorusGeometry,
    Vector3,
    type BufferGeometry,
    type Matrix4,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBulbs, star } from './ornament';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band } from './shapes';
import { addTimber, type Line, type Point } from './timber';
import { shift, spin, type Whirl } from './whirl';

const TURN = Math.PI * 2;
const NOBODY = new Vector3(0, 0, 0);
const [KELP, BRONZE, TEAL, CAP] = ['#46904c', '#a87a3c', '#2f8f88', '#3f9fd8'];

const TOWERS = [
    [-34.62, 34.72],
    [-33.62, 34.08],
] as const;
const [YELLOW, AMBER, FLAME, SCARLET, MAGENTA, PURPLE] = [
    '#f2be2c',
    '#ee8a24',
    '#e2562a',
    '#cc2e30',
    '#c02c62',
    '#8a3a9a',
];

const LOBES = 10;
// How far out and how high each ring of a bell lies, for a bell one across.
const BELL = [
    [0, 0.66],
    [0.42, 0.6],
    [0.76, 0.42],
    [0.98, 0.14],
    [0.95, -0.1],
] as const;

// One ring of a bell's skin, pinched between its lobes and hanging in scallops at its hem.
function bellRing(size: number, row: number): Line {
    const [out, up] = BELL[row] ?? [0, 0];
    const count = LOBES * 2;
    return Array.from({ length: count + 1 }, (_, i) => {
        const pinched = i % 2 === 1;
        const angle = (i / count) * TURN;
        const reach = out * size * (pinched ? 0.9 : 1.04);
        const hem = row === BELL.length - 1 && !pinched ? -0.06 : 0;
        const y = (up + hem) * size;
        return [Math.sin(angle) * reach, y, Math.cos(angle) * reach] as const;
    });
}

// A ribbed bell in one colour with wavy bands in another, and a pale glow in its hollow.
function addBell(put: Put, size: number, y: number, skin: string, wave: string): void {
    const at = [0, y, 0] as const;
    const mix = (row: number, share: number): Line => {
        const [upper, lower] = [bellRing(size, row), bellRing(size, row + 1)];
        return upper.map(([x, high, z], i) => {
            const [far, low, away] = lower[i] ?? [x, high, z];
            const s = share + (i % 2 ? 0.12 : -0.12);
            return [x + (far - x) * s, high + (low - high) * s, z + (away - z) * s] as const;
        });
    };
    put(band(bellRing(size, 1), bellRing(size, 0)), skin, at);
    put(band(mix(1, 0.4), bellRing(size, 1)), wave, at);
    put(band(bellRing(size, 2), mix(1, 0.4)), skin, at);
    put(band(mix(2, 0.45), bellRing(size, 2)), skin, at);
    put(band(bellRing(size, 3), mix(2, 0.45)), wave, at);
    put(band(bellRing(size, 4), bellRing(size, 3)), skin, at);
    const hollow = new CircleGeometry(size * 0.9, 10).rotateX(Math.PI / 2);
    put(hollow, skin, [0, y - size * 0.02, 0], undefined, WALL.neon);
}

const JELLIES = 6;
const [LOW, HIGH, OUT, SIZE] = [0.42, 1.68, 0.365, 0.165];

// Mostly white, because each copy gets a colour of its own.
function jellyCar(put: Put): void {
    addBell(put, SIZE, 0, '#ffffff', '#f09070');
    around(5, (angle) => {
        const at = [Math.sin(angle) * 0.08, -0.012, Math.cos(angle) * 0.08] as const;
        put(new CircleGeometry(0.02, 6).rotateX(Math.PI / 2), '#4a3a5a', at);
    });
}

function jellySeat(put: Put): void {
    for (const side of [-1, 1]) {
        addTimber(put, '#3aa79c', [side * 0.06, 0, 0], [side * 0.075, -0.26, 0], 0.01);
        addTimber(put, '#3aa79c', [side * 0.075, -0.26, 0], [side * 0.075, -0.3, 0.06], 0.01);
    }
    put(new BoxGeometry(0.16, 0.014, 0.055), TEAL, [0, -0.262, 0.012]);
    put(new BoxGeometry(0.16, 0.065, 0.012), TEAL, [0, -0.225, -0.02]);
    addTimber(put, '#3aa79c', [-0.075, -0.215, 0.045], [0.075, -0.215, 0.045], 0.01);
}

function jellyRiders(put: Put): void {
    for (const [x, shirt, skin] of [
        [-0.036, '#e8e4dc', '#c99a78'],
        [0.036, '#3f6fb0', '#7a543c'],
    ] as const) {
        put(new BoxGeometry(0.044, 0.056, 0.03), shirt, [x, -0.225, 0.004]);
        put(new BoxGeometry(0.038, 0.016, 0.05), '#3c4a6a', [x, -0.246, 0.032]);
        put(new IcosahedronGeometry(0.0185, 0), skin, [x, -0.176, 0.004]);
    }
}

// Up slowly, then down in a few drifting drops.
export function jellyHeight(seconds: number): number {
    const into = (seconds % 24) / 24;
    if (into < 0.4) return 0.5 - 0.5 * Math.cos((into / 0.4) * Math.PI);
    const down = (into - 0.4) / 0.6;
    return 1 - down - 0.06 * Math.sin(down * TURN * 3);
}

function poseJelly(out: Matrix4, i: number, turned: number, power: number): Matrix4 {
    spin(out, (i / JELLIES) * TURN);
    const sway = 0.012 * Math.sin(turned * 1.7 + i) * power;
    const up = LOW + (HIGH - LOW) * jellyHeight(turned + (i % 2) * 2);
    return shift(out, 0, LOW + (up - LOW) * power, OUT + sway);
}

const jellyfish = (tower: 0 | 1): Whirl => ({
    ride: "Jumpin' Jellyfish",
    at: TOWERS[tower],
    reach: 2.2,
    top: 2.5,
    cycle: { run: 72, rest: 20, ramp: 5 },
    into: tower ? 34 : 8,
    parts: [
        {
            name: tower ? 'east jellyfish' : 'west jellyfish',
            count: JELLIES,
            lit: true,
            draw: jellyCar,
            colours: [YELLOW, MAGENTA, FLAME, PURPLE, AMBER, SCARLET],
            pose: (out, i, { turned, power }) => poseJelly(out, i, turned, power),
        },
        {
            name: tower ? 'east jellyfish seats' : 'west jellyfish seats',
            count: JELLIES,
            draw: jellySeat,
            pose: (out, i, { turned, power }) => poseJelly(out, i, turned, power),
        },
        {
            name: tower ? 'east jellyfish riders' : 'west jellyfish riders',
            count: JELLIES,
            draw: jellyRiders,
            pose(out, i, { turned, power, seconds }) {
                poseJelly(out, i, turned, power);
                if (seconds === 0) out.scale(NOBODY);
            },
        },
    ],
});

export const jumpinJellyfish: readonly Whirl[] = [jellyfish(0), jellyfish(1)];

const TRUNK = { foot: 0.15, head: 0.1, high: 1.82 } as const;
const trunkAt = (y: number) => TRUNK.foot + (y / TRUNK.high) * (TRUNK.head - TRUNK.foot);
const onTrunk = (angle: number, y: number, out: number): Point => {
    const reach = trunkAt(y) + out;
    return [Math.sin(angle) * reach, y, Math.cos(angle) * reach];
};

const WINDS = 2.6;
const STEPS = 52;
// Torn edges, the same every time.
const ragged = (i: number, by: number) =>
    Math.sin(i * 2.1 + by) * 0.6 + Math.sin(i * 0.9 + by * 3) * 0.4;

// A broad torn sheet of kelp winding up the trunk, with a green edge that is neon after dark.
function addKelp(put: Put): void {
    const edge = (lift: (i: number) => number, out: number): Line =>
        Array.from({ length: STEPS + 1 }, (_, i) => {
            const share = i / STEPS;
            const y = 0.06 + share * 1.52 + lift(i) * (1 - share * 0.35);
            return onTrunk(share * WINDS * TURN, Math.min(y, 1.8), out);
        });
    const foot = (i: number) => 0.02 * ragged(i, 1);
    const top = (i: number) => 0.27 + 0.034 * ragged(i, 4);
    const middle = (i: number) => 0.09 + 0.02 * ragged(i, 7);
    put(band(edge(foot, 0.022), edge(middle, 0.03)), BRONZE, [0, 0, 0]);
    put(band(edge(middle, 0.03), edge(top, 0.02)), KELP, [0, 0, 0]);
    const rim = band(
        edge((i) => top(i) - 0.012, 0.024),
        edge((i) => top(i) + 0.014, 0.021),
    );
    put(rim, '#6fe04a', [0, 0, 0], undefined, WALL.neon);
    for (let i = 5; i < STEPS; i += 8) {
        const share = i / STEPS;
        const y = 0.06 + share * 1.52 + 0.18 * (1 - share * 0.35);
        const angle = share * WINDS * TURN;
        put(
            star(5, 0.032, 0.5),
            i % 3 ? '#d8402e' : '#ee8a24',
            onTrunk(angle, y, 0.036),
            (fish) => {
                fish.rotation.set(0, angle, i, 'YXZ');
            },
        );
    }
}

function addBubbles(put: Put): void {
    for (let i = 0; i < 22; i++) {
        const [angle, y] = [i * 2.4, 0.08 + ((i * 7) % 22) * 0.036];
        const size = 0.011 + (i % 3) * 0.005;
        put(new CircleGeometry(size * 1.1, 5), '#cfeef6', onTrunk(angle, y, 0.006), (bubble) => {
            bubble.rotation.y = angle;
        });
    }
}

// A leaf like a flame, which curls to one side as it reaches out and up.
function flame(angle: number, from: number, long: number, y: number): BufferGeometry {
    const at = (out: number, aside: number, up: number): Point => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        return [sin * out + cos * aside, y + up, cos * out - sin * aside];
    };
    return band(
        [at(from, -0.012, 0), at(from + long * 0.45, 0.006, 0.02), at(from + long, 0.05, 0.075)],
        [at(from, 0.014, 0), at(from + long * 0.5, 0.05, 0.034), at(from + long, 0.052, 0.078)],
    );
}

const CROWN = { y: 1.96, inner: 0.25, outer: 0.37 } as const;

// An open wheel of kelp on curling spokes, where the lines that lift the jellyfish hang from.
function addCrown(put: Put): void {
    const { y, inner, outer } = CROWN;
    put(new CylinderGeometry(0.17, 0.1, 0.14, 10, 1, true), '#c89a3e', [0, y - 0.17, 0]);
    put(new CylinderGeometry(0.075, 0.1, 0.12, 10), '#2f6f98', [0, y - 0.03, 0]);
    put(new SphereGeometry(0.07, 8, 3, 0, TURN, 0, Math.PI / 2), CAP, [0, y + 0.03, 0]);
    around(8, (angle) => {
        const at = (turn: number, out: number, up: number): Point => [
            Math.sin(angle + turn) * out,
            y + up,
            Math.cos(angle + turn) * out,
        ];
        addTimber(put, '#5a8a94', at(0, 0.07, -0.05), at(0.3, inner, 0), 0.026, 0.016);
        addTimber(put, '#5a8a94', at(0.3, inner, 0), at(0.75, outer, 0.01), 0.022, 0.014);
    });
    for (const [reach, sides] of [
        [outer, 18],
        [inner, 12],
    ] as const)
        put(new TorusGeometry(reach, 0.012, 3, sides).rotateX(Math.PI / 2), '#6a7a5a', [0, y, 0]);
    const spots: Point[] = [];
    around(26, (angle, i) => {
        const long = 0.11 + (i % 3) * 0.016;
        put(flame(angle, outer - 0.01, long, y), i % 4 ? BRONZE : '#7a9a5a', [0, 0, 0]);
        const far = outer + long * 0.62;
        spots.push([Math.sin(angle + 0.06) * far, y + 0.05, Math.cos(angle + 0.06) * far]);
    });
    around(14, (angle, i) => {
        put(flame(angle, inner - 0.02, 0.09, y + 0.01), i % 3 ? '#b88a48' : KELP, [0, 0, 0]);
        spots.push([Math.sin(angle) * (inner + 0.05), y + 0.05, Math.cos(angle) * (inner + 0.05)]);
    });
    addBulbs(put, spots, '#ffe2b4', 0.009);
}

function addTower(put: Put): void {
    const { foot, head, high } = TRUNK;
    const split = 0.62;
    const waist = trunkAt(split);
    put(new CylinderGeometry(0.3, 0.33, 0.05, 14), '#c9bca4', [0, 0.025, 0]);
    put(new CylinderGeometry(waist, foot, split, 12, 1, true), '#2f9a86', [0, split / 2, 0]);
    const upper = new CylinderGeometry(head, waist, high - split, 12, 1, true);
    put(upper, '#1f78a4', [0, (high + split) / 2, 0]);
    addKelp(put);
    addBubbles(put);
    addCrown(put);
}

// Jellyfish on poles that shade the people in the queue.
const SHADES = [
    [-34.35, 34.08, YELLOW, FLAME],
    [-34.2, 33.62, SCARLET, MAGENTA],
    [-33.2, 33.42, FLAME, SCARLET],
    [-33.9, 35.14, SCARLET, PURPLE],
    [-32.98, 33.72, MAGENTA, PURPLE],
    [-35.12, 34.2, YELLOW, AMBER],
] as const;
const SHADE_HIGH = 0.46;

// The yellow jellyfish that carries the ride's name, on a tangle of purple tentacles.
const SIGN = { x: -32.72, z: 34.02, turn: 1.1 } as const;

function addSign(pieces: Pieces): void {
    const { x, z, turn } = SIGN;
    const put = pieces.group(x, z, 1, { turn });
    addBell(put, 0.25, 0.5, '#f6cc2a', '#f0a824');
    for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * TURN;
        const bend = (out: number, y: number, twist: number): Point => [
            Math.sin(angle + twist) * out,
            y,
            Math.cos(angle + twist) * out * 0.7,
        ];
        const line = [
            bend(0.13, 0.48, 0),
            bend(0.17, 0.34, 0.4),
            bend(0.1, 0.18, 0.1),
            bend(0.14, 0, 0.5),
        ];
        line.slice(1).forEach((to, k) => {
            addTimber(put, k % 2 ? '#5a3a9a' : '#4a2f86', line[k] ?? to, to, 0.036 - k * 0.006);
        });
    }
    const board = { x, z, turn };
    addWords(pieces, { ...board, out: 0.258 }, 'JUMPIN', {
        gap: 0.054,
        base: 0.522,
        height: 0.057,
        colour: '#2f6fd0',
        flat: true,
        glow: true,
    });
    addWords(pieces, { ...board, out: 0.268 }, 'JELLYFISH', {
        gap: 0.034,
        base: 0.474,
        height: 0.036,
        colour: '#2f6fd0',
        flat: true,
        glow: true,
    });
}

export function addJellyfish(pieces: Pieces): void {
    for (const [x, z] of TOWERS) addTower(pieces.group(x, z));
    for (const [x, z, skin, wave] of SHADES) {
        const put = pieces.group(x, z);
        addBell(put, 0.17, SHADE_HIGH, skin, wave);
        put(new CylinderGeometry(0.01, 0.012, SHADE_HIGH, 5, 1, true), '#2c4a48', [
            0,
            SHADE_HIGH / 2,
            0,
        ]);
    }
    addSign(pieces);
}

export const jellyFootprints = (): readonly Flat[] => [
    ...TOWERS.map(([x, z]) => circle(x, z, 0.44)),
    ...SHADES.map(([x, z]) => circle(x, z, 0.03)),
    circle(SIGN.x, SIGN.z, 0.2),
];
export const jellyRoofs = (): readonly Flat[] => SHADES.map(([x, z]) => circle(x, z, 0.18));
