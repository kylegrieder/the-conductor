import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    PlaneGeometry,
    type BufferGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { ringLine } from './ornament';
import { circle, placed } from './outline';
import { type Pieces, type Put } from './pieces';
import { band, wedge } from './shapes';
import { SWINGS } from './silly-swings';
import { addFence, addTimber, type Point } from './timber';

const [CREAM, STONE, RAIL, ROOF, SAGE] = ['#efe6d2', '#d9c9ae', '#2f6a54', '#9a938a', '#93a68c'];
const { x: X, z: Z, deck: DECK } = SWINGS;
const TURN = Math.PI * 2;
const [EDGE, CORE] = [1.26, 0.46];

const spot = (angle: number, out: number, y: number): Point => [
    X + Math.sin(angle) * out,
    y,
    Z + Math.cos(angle) * out,
];
const arc = (from: number, to: number, out: number, y: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => spot(from + ((to - from) * i) / count, out, y));

// The columns stand clear of the walks that pass below the deck.
const COLUMNS = Array.from({ length: 14 }, (_, i) => ((i + 0.5) / 14) * TURN);

const STAIRS = { x: X - EDGE, z: Z + 0.02, steps: 12, long: 0.72, wide: 0.24 } as const;
const GAP = Math.asin(STAIRS.wide / 2 / EDGE) + 0.02;

function addLanding(put: Put): void {
    put(new CylinderGeometry(EDGE, EDGE, 0.03, 36), '#cbb892', [X, DECK - 0.015, Z]);
    put(new CylinderGeometry(EDGE + 0.02, EDGE + 0.02, 0.075, 36, 1, true), CREAM, [
        X,
        DECK - 0.045,
        Z,
    ]);
    put(new CylinderGeometry(EDGE + 0.028, EDGE + 0.028, 0.012, 36, 1, true), SAGE, [
        X,
        DECK - 0.05,
        Z,
    ]);
    for (const angle of COLUMNS) {
        const [x, , z] = spot(angle, EDGE - 0.02, 0);
        put(new CylinderGeometry(0.026, 0.03, 0.34, 6, 1, true), CREAM, [x, 0.17, z]);
        put(new BoxGeometry(0.075, 0.09, 0.075), STONE, [x, 0.045, z]);
        // Brackets, which make arches between one column and the next
        for (const side of [-1, 1]) {
            const [from, to] = [spot(angle, EDGE, 0.27), spot(angle + side * 0.12, EDGE, 0.345)];
            addTimber(put, CREAM, from, to, 0.026, 0.02);
        }
    }
    // Railed all round, but for the head of the stairs
    const west = -Math.PI / 2;
    addFence(put, arc(west + GAP, west - GAP + TURN, EDGE - 0.02, DECK, 30), {
        colour: RAIL,
        height: 0.11,
        bars: 2,
        gap: 0.21,
        thick: 0.01,
    });
}

const LANTERNS = [0.1, 0.62, 1.15, 1.75, 2.35, 2.95, 5.35, 5.85];

// Square cream lanterns on posts, which stand all along the rail.
function addLanterns(put: Put): void {
    for (const angle of LANTERNS) {
        const [x, , z] = spot(angle, EDGE - 0.02, 0);
        const turned = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = angle;
        };
        put(new BoxGeometry(0.022, 0.24, 0.022), CREAM, [x, DECK + 0.12, z], turned);
        put(new BoxGeometry(0.06, 0.08, 0.06), '#fff0cc', [x, DECK + 0.28, z], turned, WALL.neon);
        for (const y of [0.235, 0.325])
            put(new BoxGeometry(0.072, 0.012, 0.072), CREAM, [x, DECK + y, z], turned);
        put(
            new ConeGeometry(0.055, 0.05, 4).rotateY(Math.PI / 4),
            CREAM,
            [x, DECK + 0.355, z],
            turned,
        );
    }
}

function addStairs(put: Put): void {
    const { x, z, steps, long, wide } = STAIRS;
    for (let i = 0; i < steps; i++) {
        const top = DECK - 0.01 - (i * DECK) / steps;
        const at = [x - ((i + 0.5) * long) / steps, top / 2, z] as const;
        put(new BoxGeometry(long / steps, top, wide), '#e2d6bf', at);
    }
    for (const side of [-1, 1]) {
        const out = z + (side * wide) / 2;
        const line = [
            [x, DECK, out],
            [x - long, 0.02, out],
        ] as const;
        addFence(put, line, { colour: RAIL, height: 0.1, bars: 2, gap: 0.18, thick: 0.01 });
    }
}

// The roof over the queue bends round the south-west of the deck, between two small towers.
const QUEUE = { from: -1.32, to: -3.35, inner: 1.1, outer: 1.46, high: 0.79 } as const;
const QUEUE_POSTS = [1, 2, 3, 4, 5].map((i) => QUEUE.from + ((QUEUE.to - QUEUE.from) * i) / 6);
export const TOWERS = [-1.24, -3.45].map((angle) => ({ angle, at: spot(angle, 1.27, 0) }));

function addQueueRoof(put: Put): void {
    const { from, to, inner, outer, high } = QUEUE;
    const middle = (inner + outer) / 2;
    const rows = [
        arc(from, to, inner, high, 16),
        arc(from, to, middle, high + 0.045, 16),
        arc(from, to, outer, high, 16),
    ] as const;
    put(band(rows[0], rows[1]), ROOF, [0, 0, 0]);
    put(band(rows[1], rows[2]), ROOF, [0, 0, 0]);
    put(
        band(arc(from, to, inner, high - 0.006, 16), arc(from, to, outer, high - 0.006, 16)),
        CREAM,
        [0, 0, 0],
    );
    for (const out of [inner, outer]) {
        const edge = arc(from, to, out, high - 0.045, 16);
        put(band(edge, arc(from, to, out, high + 0.004, 16)), CREAM, [0, 0, 0]);
    }
    for (const angle of QUEUE_POSTS) {
        const [x, , z] = spot(angle, inner + 0.03, 0);
        put(new CylinderGeometry(0.014, 0.016, high - DECK, 6, 1, true), CREAM, [
            x,
            (high + DECK) / 2,
            z,
        ]);
        const [far, , away] = spot(angle, outer - 0.03, 0);
        put(new CylinderGeometry(0.018, 0.022, high, 6, 1, true), CREAM, [far, high / 2, away]);
    }
}

const TOWER_POSTS = [
    [-0.14, -0.12],
    [0.14, -0.12],
    [0.14, 0.12],
    [-0.14, 0.12],
] as const;

// A little square tower with a louvred cupola and a spike.
function addTower(pieces: Pieces, { angle, at }: (typeof TOWERS)[number]): void {
    const put = pieces.group(at[0], at[2], 1, { turn: angle });
    for (const [x, z] of TOWER_POSTS) put(new BoxGeometry(0.045, 0.84, 0.045), CREAM, [x, 0.42, z]);
    put(new BoxGeometry(0.34, 0.12, 0.32), CREAM, [0, 0.86, 0]);
    put(new BoxGeometry(0.42, 0.025, 0.4), '#f6f0e2', [0, 0.93, 0]);
    put(new ConeGeometry(0.27, 0.07, 4, 1, true).rotateY(Math.PI / 4), ROOF, [0, 0.977, 0]);
    put(new BoxGeometry(0.1, 0.1, 0.1), CREAM, [0, 1.03, 0]);
    put(new BoxGeometry(0.075, 0.07, 0.104), '#b8b0a0', [0, 1.03, 0]);
    put(new BoxGeometry(0.104, 0.07, 0.075), '#b8b0a0', [0, 1.03, 0]);
    put(new ConeGeometry(0.09, 0.05, 4, 1, true).rotateY(Math.PI / 4), ROOF, [0, 1.105, 0]);
    addTimber(put, '#6a7078', [0, 1.12, 0], [0, 1.25, 0], 0.007);
}

// Grey gables on posts over the water, where the paths under the deck look out.
const LOOKOUTS = [
    { x: -33.78, z: 36.86, turn: Math.PI, wide: 0.5 },
    { x: -32.86, z: 37.36, turn: 2.15, wide: 0.54 },
    { x: -32.58, z: 38.42, turn: 1.42, wide: 0.5 },
] as const;

const lookoutPosts = (wide: number) =>
    [
        [0.05 - wide / 2, -0.12],
        [wide / 2 - 0.05, -0.12],
        [wide / 2 - 0.05, 0.13],
        [0.05 - wide / 2, 0.13],
    ] as const;

function addLookout(pieces: Pieces, { x, z, turn, wide }: (typeof LOOKOUTS)[number]): void {
    const put = pieces.group(x, z, 1, { turn });
    const half = wide / 2 - 0.05;
    for (const [px, pz] of lookoutPosts(wide))
        put(new BoxGeometry(0.04, 0.36, 0.04), CREAM, [px, 0.12, pz]);
    addGable(put, wide, 0.4, 0.11, 0.3);
    addFence(
        put,
        [
            [-half, 0, 0.13],
            [half, 0, 0.13],
        ],
        { colour: RAIL, height: 0.1, bars: 2, gap: 0.12, thick: 0.009 },
    );
}

// Low slopes that show their gable along +z, with a cream board under each edge.
function addGable(put: Put, wide: number, deep: number, tall: number, eaves: number): void {
    const end = (): BufferGeometry =>
        band(
            [
                [-wide / 2, 0, 0],
                [wide / 2, 0, 0],
            ],
            [
                [0, tall, 0],
                [0, tall, 0],
            ],
        );
    put(wedge(wide + 0.06, tall, deep), ROOF, [0, eaves + 0.012, 0]);
    put(end(), CREAM, [0, eaves, deep / 2 + 0.004]);
    for (const side of [-1, 1]) {
        const [low, top] = [
            [side * (wide / 2 + 0.03), eaves, deep / 2 + 0.012],
            [0, eaves + tall + 0.012, deep / 2 + 0.012],
        ] as const;
        addTimber(put, '#f8f3e8', low, top, 0.024, 0.026);
    }
}

// The way in under its gable, and the lift tower beside it.
const GATE = { x: -36.16, z: 38.72, turn: -2 } as const;
const GATE_POSTS = [
    [-0.27, 0.17],
    [0.27, 0.17],
    [-0.27, -0.17],
    [0.27, -0.17],
] as const;
const LIFT = { x: -35.72, z: 39.2, turn: -2, wide: 0.27 } as const;

function addGate(pieces: Pieces): void {
    const put = pieces.group(GATE.x, GATE.z, 1, { turn: GATE.turn });
    for (const [x, z] of GATE_POSTS) {
        put(new CylinderGeometry(0.03, 0.033, 0.42, 8, 1, true), CREAM, [x, 0.21, z]);
        put(new BoxGeometry(0.085, 0.09, 0.085), '#b09684', [x, 0.045, z]);
        put(new BoxGeometry(0.075, 0.022, 0.075), SAGE, [x, 0.4, z]);
    }
    put(new BoxGeometry(0.62, 0.05, 0.42), CREAM, [0, 0.435, 0]);
    addGable(put, 0.76, 0.5, 0.17, 0.46);
    put(new BoxGeometry(0.54, 0.08, 0.012), '#3c3a44', [0, 0.44, 0.262]);
    for (const y of [0.408, 0.472]) put(new PlaneGeometry(0.52, 0.004), '#d8c08a', [0, y, 0.2705]);
    addWords(pieces, { ...GATE, out: 0.272 }, 'SILLY SYMPHONY SWINGS', {
        gap: 0.0245,
        base: 0.426,
        height: 0.028,
        colour: '#f2c24a',
        flat: true,
        glow: true,
    });
}

function addLift(pieces: Pieces): void {
    const { x, z, turn, wide } = LIFT;
    const put = pieces.group(x, z, 1, { turn });
    put(new BoxGeometry(wide, 0.98, wide), '#e6d4c4', [0, 0.49, 0]);
    put(new BoxGeometry(wide + 0.02, 0.03, wide + 0.02), '#f2e8da', [0, DECK, 0]);
    put(new BoxGeometry(wide + 0.02, 0.03, wide + 0.02), '#f2e8da', [0, 0.74, 0]);
    put(new BoxGeometry(wide + 0.12, 0.035, wide + 0.12), CREAM, [0, 0.99, 0]);
    put(new ConeGeometry(0.25, 0.07, 4, 1, true).rotateY(Math.PI / 4), ROOF, [0, 1.04, 0]);
    put(new BoxGeometry(0.1, 0.2, 0.01), '#a8b0b4', [0, 0.1, wide / 2 + 0.004]);
    for (const [across, tall] of [
        [-0.05, 0.12],
        [0, 0.16],
        [0.05, 0.12],
    ] as const)
        put(new BoxGeometry(0.016, tall, 0.016), CREAM, [
            across,
            0.96 - tall / 2,
            wide / 2 + 0.006,
        ]);
}

export function addSwingsDeck(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addLanding(put);
    addLanterns(put);
    addStairs(put);
    addQueueRoof(put);
    for (const tower of TOWERS) addTower(pieces, tower);
    for (const lookout of LOOKOUTS) addLookout(pieces, lookout);
    addGate(pieces);
    addLift(pieces);
}

const box = (wide: number, deep: number) =>
    [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ] as const;

const posts = (
    place: Readonly<{ x: number; z: number; turn: number }>,
    spots: readonly (readonly [number, number])[],
    radius: number,
): readonly Flat[] =>
    spots.map((post) => {
        const [x = 0, z = 0] = placed(place, [post]);
        return circle(x, z, radius);
    });

export const swingsFootprints = (): readonly Flat[] => [
    circle(X, Z, CORE + 0.03),
    ...COLUMNS.map((angle) => spot(angle, EDGE - 0.02, 0)).map(([x, , z]) => circle(x, z, 0.07)),
    ...QUEUE_POSTS.map((angle) => spot(angle, QUEUE.outer - 0.03, 0)).map(([x, , z]) =>
        circle(x, z, 0.04),
    ),
    ...TOWERS.flatMap(({ angle, at: [x, , z] }) => posts({ x, z, turn: angle }, TOWER_POSTS, 0.05)),
    ...LOOKOUTS.flatMap((lookout) => posts(lookout, lookoutPosts(lookout.wide), 0.045)),
    placed({ x: STAIRS.x - STAIRS.long / 2, z: STAIRS.z, turn: 0 }, box(STAIRS.long, 0.28)),
    ...posts(GATE, GATE_POSTS, 0.06),
    placed(LIFT, box(LIFT.wide + 0.03, LIFT.wide + 0.03)),
];

export const swingsRoofs = (): readonly Flat[] => [
    ringLine(EDGE, 0, 24).flatMap(([x, , z]) => [X + x, Z + z]),
    placed(GATE, box(0.82, 0.54)),
    ...LOOKOUTS.map((lookout) => placed(lookout, box(lookout.wide + 0.06, 0.42))),
];
