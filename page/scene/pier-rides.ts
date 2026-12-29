import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type Object3D,
} from 'three';

import { CAROUSEL, WHIRLWIND } from './pier-midway';
import { around, type Put } from './pieces';
import { addTimber } from './timber';
import { pitch, roll, shift, spin, type Whirl } from './whirl';

const TURN = Math.PI * 2;
const [RED, SILVER, GOLD, WHITE] = ['#a8262e', '#c8ccd4', '#d9a83c', '#f6f3ee'];
const every = (count: number, colours: readonly string[]) =>
    Array.from({ length: count }, (_, i) => colours[i % colours.length] ?? WHITE);
// Lies along the way a thing travels
const lying = (from: number, to: number, long: number, sides = 9) =>
    new CylinderGeometry(from, to, long, sides).rotateZ(Math.PI / 2);

const ZEPHYRS = 6;
const [FRAME_HIGH, FRAME_OUT, CABLE] = [2.8, 0.86, 2.05];
const ZEPHYR_SPEED = TURN / 9;

// The six-sided frame at the top of the Golden Zephyr, which its rockets hang from.
function zephyrFrame(put: Put): void {
    around(ZEPHYRS, (angle) => {
        const tip = (turn: number, out = FRAME_OUT, y = FRAME_HIGH) =>
            [Math.sin(turn) * out, y, Math.cos(turn) * out] as const;
        const next = angle + TURN / ZEPHYRS;
        addTimber(put, RED, [0, FRAME_HIGH, 0], tip(angle), 0.035);
        addTimber(put, RED, [0, FRAME_HIGH + 0.24, 0], tip(angle), 0.025);
        addTimber(put, RED, tip(angle), tip(next), 0.03);
        addTimber(put, RED, tip(angle, 0.45), tip(next, 0.45), 0.02);
    });
    put(new CylinderGeometry(0.1, 0.1, 0.3, 8), RED, [0, FRAME_HIGH + 0.1, 0]);
    put(new ConeGeometry(0.05, 0.34, 6), '#e8d38a', [0, FRAME_HIGH + 0.42, 0]);
}

// A long silver rocket with an open row of seats, on the cables that fan out over it.
function zephyrRocket(put: Put): void {
    put(new SphereGeometry(0.095, 10, 7).scale(3.4, 1, 1), SILVER, [0, -CABLE, 0]);
    put(new BoxGeometry(0.34, 0.03, 0.1), '#7a3a34', [0, -CABLE + 0.078, 0]);
    put(lying(0.045, 0.028, 0.08), GOLD, [-0.32, -CABLE, 0]);
    put(new ConeGeometry(0.035, 0.12, 8).rotateZ(-Math.PI / 2), GOLD, [0.35, -CABLE, 0]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.12, 0.012, 0.09), RED, [-0.24, -CABLE, side * 0.09]);
        for (const x of [-0.2, 0, 0.2])
            addTimber(
                put,
                '#8c9199',
                [x, -CABLE + 0.08, side * 0.05],
                [x * 0.3, 0, side * 0.02],
                0.007,
            );
    }
    put(new BoxGeometry(0.12, 0.09, 0.012), RED, [-0.25, -CABLE + 0.09, 0]);
}

const zephyr: Whirl = {
    ride: 'Golden Zephyr',
    at: [-30.2, 34.8],
    reach: 3.2,
    top: 3.4,
    cycle: { run: 85, rest: 25, ramp: 10 },
    into: 30,
    parts: [
        {
            name: 'zephyr frame',
            count: 1,
            draw: zephyrFrame,
            pose: (out, _, { turned }) => spin(out, turned * ZEPHYR_SPEED),
        },
        {
            name: 'zephyr rockets',
            count: ZEPHYRS,
            draw: zephyrRocket,
            pose(out, i, { turned, power }) {
                spin(out, (i / ZEPHYRS) * TURN + turned * ZEPHYR_SPEED);
                pitch(shift(out, 0, FRAME_HIGH, FRAME_OUT), -0.3 * power * power);
            },
        },
    ],
};

const SWING_ROWS = [
    { count: 16, out: 0.66 },
    { count: 16, out: 0.5 },
    { count: 8, out: 0.35 },
] as const;
const SWINGS = SWING_ROWS.reduce((sum, { count }) => sum + count, 0);
const SWING_SPEED = TURN / 7;
const [TOP_LOW, TOP_RISE, CHAIN] = [1.32, 0.34, 0.86];

// The orchestra's drum rises as it turns, and leans over so that the riders swoop.
const poseTop = (
    out: Parameters<Whirl['parts'][number]['pose']>[0],
    turned: number,
    power: number,
) => {
    const lean = 0.13 * power * power;
    const way = turned * 0.45;
    shift(out, 0, TOP_LOW + TOP_RISE * power, 0);
    pitch(out, lean * Math.cos(way));
    roll(out, lean * Math.sin(way));
    return spin(out, turned * SWING_SPEED);
};

function swingsTop(put: Put): void {
    put(new CylinderGeometry(0.25, 0.18, 0.62, 14), '#2f5fa0', [0, -0.28, 0]);
    put(new CylinderGeometry(0.7, 0.27, 0.16, 24), '#24406e', [0, 0.06, 0]);
    put(new CylinderGeometry(0.72, 0.72, 0.07, 24, 1, true), '#c23a36', [0, 0.16, 0]);
    put(new CylinderGeometry(0.73, 0.73, 0.018, 24, 1, true), GOLD, [0, 0.2, 0]);
    around(12, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        addTimber(put, '#f2d58a', [x * 0.28, -0.03, z * 0.28], [x * 0.68, 0.125, z * 0.68], 0.014);
    });
    for (let i = 0; i < 16; i++) {
        const slice = new ConeGeometry(0.72, 0.22, 1, 1, true, (i / 16) * TURN, TURN / 16);
        put(slice, i % 2 ? '#f3ece0' : '#e0bfb2', [0, 0.3, 0]);
    }
    put(new SphereGeometry(0.06, 8, 6), '#f2c94c', [0, 0.43, 0]);
}

// A chair for one, hung from four chains.
function swingChair(put: Put): void {
    put(new BoxGeometry(0.05, 0.012, 0.05), '#c23a36', [0, -CHAIN, 0]);
    put(new BoxGeometry(0.01, 0.05, 0.05), '#c23a36', [-0.024, -CHAIN + 0.03, 0]);
    for (const side of [-0.022, 0.022]) {
        addTimber(put, '#d0d0d0', [0.02, -CHAIN, side], [0, 0, side * 0.6], 0.004);
        addTimber(put, '#2e2e30', [-0.02, -CHAIN, side], [-0.002, -0.45, side * 0.8], 0.006);
    }
}

function swingSeat(i: number): { readonly angle: number; readonly out: number } {
    let left = i;
    for (const [row, { count, out }] of SWING_ROWS.entries()) {
        if (left < count) return { angle: ((left + row * 0.5) / count) * TURN, out };
        left -= count;
    }
    return { angle: 0, out: 0 };
}
const SWING_SEATS = Array.from({ length: SWINGS }, (_, i) => swingSeat(i));

const swings: Whirl = {
    ride: 'Silly Symphony Swings',
    at: [-33.9, 38.2],
    reach: 2,
    top: 2.4,
    cycle: { run: 80, rest: 26, ramp: 9 },
    into: 20,
    parts: [
        {
            name: 'swings drum',
            count: 1,
            draw: swingsTop,
            pose: (out, _, { turned, power }) => poseTop(out, turned, power),
        },
        {
            name: 'swings chairs',
            count: SWINGS,
            draw: swingChair,
            pose(out, i, { turned, power }) {
                const seat = SWING_SEATS[i];
                if (!seat) return;
                shift(
                    spin(poseTop(out, turned, power), seat.angle),
                    0,
                    0.02 + seat.out * 0.12,
                    seat.out,
                );
                pitch(out, -0.62 * power * power);
            },
        },
    ],
};

const BALLS = 8;
const [MAST, WHIRL_ARM] = [0.5, 0.52];
const WHIRL_SPEED = TURN / 8;

function whirlwindMast(put: Put): void {
    put(new CylinderGeometry(0.1, 0.16, 0.66, 12), '#6a4a9c', [0, 0.4, 0]);
    put(new CylinderGeometry(0.17, 0.12, 0.08, 12), '#4f9ac8', [0, 0.72, 0]);
    put(new SphereGeometry(0.12, 12, 8), '#e8c84a', [0, 0.82, 0]);
    around(5, (angle, i) => {
        const colour = ['#f2cf3a', '#4f8fd0', '#c8403a', '#8a5ab0', '#5fa850'][i] ?? GOLD;
        const at = [Math.sin(angle) * 0.13, 0.62, Math.cos(angle) * 0.13] as const;
        put(new SphereGeometry(0.045, 8, 6), colour, at);
    });
}

// A bent purple arm with its cap, in the way that a claw holds a marble.
function whirlwindArm(put: Put): void {
    addTimber(put, '#7a58ac', [0, 0, 0.08], [0, 0.17, WHIRL_ARM * 0.62], 0.055);
    addTimber(put, '#7a58ac', [0, 0.17, WHIRL_ARM * 0.6], [0, 0.17, WHIRL_ARM], 0.05);
    const cap = new SphereGeometry(0.1, 10, 4, 0, TURN, 0, Math.PI / 2);
    put(cap, '#6a4a9c', [0, 0.1, WHIRL_ARM]);
    put(new TorusGeometry(0.095, 0.018, 5, 12).rotateX(Math.PI / 2), '#8a6abc', [
        0,
        0.1,
        WHIRL_ARM,
    ]);
}

function memoryBall(put: Put): void {
    put(new SphereGeometry(0.115, 12, 9), WHITE, [0, 0, WHIRL_ARM]);
    // The open half that the riders sit in
    put(new SphereGeometry(0.119, 8, 3, 0.4, 2.3, 0.9, 0.75), '#4a3a5a', [0, 0, WHIRL_ARM]);
}

const poseBall: Whirl['parts'][number]['pose'] = (out, i, { turned, power, seconds }) => {
    const lift = -0.3 + power * (0.42 + 0.16 * Math.sin(seconds * 0.5 + (i / BALLS) * TURN));
    spin(out, (i / BALLS) * TURN + turned * WHIRL_SPEED);
    pitch(shift(out, 0, MAST, 0), -lift);
};

const whirlwind: Whirl = {
    ride: 'Inside Out',
    at: [WHIRLWIND.x, WHIRLWIND.z],
    reach: 1,
    top: 1.4,
    cycle: { run: 80, rest: 22, ramp: 7 },
    into: 45,
    parts: [
        {
            name: 'whirlwind mast',
            count: 1,
            draw: whirlwindMast,
            pose: (out, _, { turned }) => spin(out, turned * WHIRL_SPEED),
        },
        { name: 'whirlwind arms', count: BALLS, draw: whirlwindArm, pose: poseBall },
        {
            name: 'memory balls',
            count: BALLS,
            draw: memoryBall,
            colours: [
                '#f2cf3a',
                '#4f8fd0',
                '#c8403a',
                '#e88ab8',
                '#8fc8e8',
                '#b8406a',
                '#f0b040',
                '#8a5ab0',
            ],
            pose: poseBall,
        },
    ],
};

const CRITTER_ROWS = [0.62, 0.46, 0.3] as const;
const CRITTERS = 30;
const CRITTER_SPEED = TURN / 17;

function critterDeck(put: Put): void {
    put(
        new CylinderGeometry(CAROUSEL.radius * 0.93, CAROUSEL.radius * 0.93, 0.02, 24),
        '#b8864e',
        [0, 0.08, 0],
    );
    put(new CylinderGeometry(0.17, 0.17, 0.52, 10), '#c8372f', [0, 0.35, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.17, 0.36, Math.cos(angle) * 0.17] as const;
        put(new BoxGeometry(0.09, 0.26, 0.012), '#cfe0e6', at, (glass: Object3D) => {
            glass.rotation.y = angle;
        });
    });
}

// An armadillo, a rabbit or a ram, all alike from here but for their coats.
function critter(put: Put): void {
    put(new SphereGeometry(0.045, 8, 6).scale(1.45, 0.95, 0.85), WHITE, [0, 0, 0]);
    put(new SphereGeometry(0.03, 7, 5).scale(1.2, 1, 0.9), WHITE, [0.07, 0.035, 0]);
    for (const side of [-0.013, 0.013])
        put(new BoxGeometry(0.01, 0.045, 0.012), '#d8c8b8', [0.055, 0.075, side]);
    put(new BoxGeometry(0.035, 0.05, 0.05), '#b0a090', [0.03, -0.045, 0]);
    put(new BoxGeometry(0.035, 0.05, 0.05), '#b0a090', [-0.035, -0.045, 0]);
    put(new CylinderGeometry(0.005, 0.005, 0.5, 4), '#d8c8b8', [0, 0.1, 0]);
}

const critters: Whirl = {
    ride: "Jessie's Critter Carousel",
    at: [CAROUSEL.x, CAROUSEL.z],
    reach: 1,
    top: 0,
    cycle: { run: 90, rest: 24, ramp: 6 },
    into: 55,
    parts: [
        {
            name: 'critter carousel deck',
            count: 1,
            draw: critterDeck,
            pose: (out, _, { turned }) => spin(out, turned * CRITTER_SPEED),
        },
        {
            name: 'critters',
            count: CRITTERS,
            draw: critter,
            colours: every(CRITTERS, ['#b87a4a', '#e8d8b8', '#8a8a90', '#d89a5a', '#6a4a34']),
            pose(out, i, { turned }) {
                const row = i % CRITTER_ROWS.length;
                const place = Math.floor(i / CRITTER_ROWS.length) + row * 0.5;
                const angle = (place / (CRITTERS / CRITTER_ROWS.length)) * TURN;
                spin(out, angle + turned * CRITTER_SPEED);
                const bob = row === 2 ? 0 : 0.03 * Math.sin(turned * 2 + i * 1.7);
                shift(out, 0, 0.2 + bob, CRITTER_ROWS[row] ?? 0.62);
            },
        },
    ],
};

export const JELLY_TOWERS = [
    [-34.62, 34.72],
    [-33.62, 34.08],
] as const;
const JELLIES = 6;
const [JELLY_LOW, JELLY_HIGH, JELLY_OUT] = [0.4, 1.86, 0.3];

// A striped bell with a bench for two under it.
function jellyBell(put: Put): void {
    const bell = new SphereGeometry(0.125, 12, 4, 0, TURN, 0, Math.PI / 2).scale(1, 0.85, 1);
    put(bell, WHITE, [0, 0, 0]);
    around(6, (angle) => {
        const at = [Math.sin(angle) * 0.115, 0.01, Math.cos(angle) * 0.115] as const;
        put(new SphereGeometry(0.025, 6, 4), '#e8d0c0', at);
    });
    for (const side of [-0.05, 0.05])
        addTimber(put, '#3a7a6a', [side, 0.02, 0], [side, -0.24, 0], 0.008);
    put(new BoxGeometry(0.13, 0.014, 0.05), '#3a7a6a', [0, -0.24, 0]);
    put(new BoxGeometry(0.13, 0.06, 0.012), '#3a7a6a', [0, -0.205, -0.024]);
}

// Up slowly, then down in a few drifting drops.
export function jellyHeight(seconds: number): number {
    const into = (seconds % 24) / 24;
    if (into < 0.4) return 0.5 - 0.5 * Math.cos((into / 0.4) * Math.PI);
    const down = (into - 0.4) / 0.6;
    return 1 - down - 0.06 * Math.sin(down * TURN * 3);
}

const jellyfish = (tower: 0 | 1): Whirl => ({
    ride: "Jumpin' Jellyfish",
    at: JELLY_TOWERS[tower],
    reach: 2.2,
    top: 2.5,
    cycle: { run: 72, rest: 20, ramp: 5 },
    into: tower ? 34 : 8,
    parts: [
        {
            name: tower ? 'east jellyfish' : 'west jellyfish',
            count: JELLIES,
            draw: jellyBell,
            colours: ['#e2703a', '#b8407c', '#c43c40', '#ecc044', '#cf5240', '#a8448e'],
            pose(out, i, { turned, power }) {
                spin(out, (i / JELLIES) * TURN);
                const sway = 0.012 * Math.sin(turned * 1.7 + i) * power;
                const up = JELLY_LOW + (JELLY_HIGH - JELLY_LOW) * jellyHeight(turned + (i % 2) * 2);
                shift(out, 0, JELLY_LOW + (up - JELLY_LOW) * power, JELLY_OUT + sway);
            },
        },
    ],
});

export const PIER_WHIRLS: readonly Whirl[] = [
    zephyr,
    swings,
    whirlwind,
    critters,
    jellyfish(0),
    jellyfish(1),
];
