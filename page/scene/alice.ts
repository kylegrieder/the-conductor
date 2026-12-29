import {
    BoxGeometry,
    CatmullRomCurve3,
    CylinderGeometry,
    ExtrudeGeometry,
    Matrix4,
    Shape,
    SphereGeometry,
    TorusGeometry,
    Vector3,
} from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import { around, type Put } from './pieces';
import { band } from './shapes';
import { addTimber } from './timber';
import { roll, shift, spin, type Whirl } from './whirl';

export const ALICE = [6, -45.95] as const;

type Point = readonly [x: number, y: number, z: number];
// Along the wall of the ride's building from its east corner, and out from that wall.
const CORNER = [0.7, 0.95] as const;
const yard = (along: number, out: number, y = 0): Point => [
    CORNER[0] - along * 0.817 + out * 0.577,
    y,
    CORNER[1] - along * 0.577 - out * 0.817,
];

const DECK_WIDE = 0.11;
// Where the north-west wing stands, which the cars go through on their way back to load.
const WING = 2.79;
// Out over the rabbit hole and down the winding deck, through the wing, and past the platform.
const STOPS: readonly Point[] = [
    yard(0.42, -0.35, 0.436),
    yard(0.42, 0, 0.434),
    yard(0.4, 0.22, 0.43),
    yard(0.5, 0.37, 0.425),
    yard(0.64, 0.33, 0.42),
    yard(0.78, 0.25, 0.415),
    yard(0.89, 0.35, 0.41),
    yard(0.82, 0.52, 0.4),
    yard(0.64, 0.63, 0.39),
    yard(0.57, 0.79, 0.38),
    yard(0.68, 0.94, 0.37),
    yard(0.87, 0.98, 0.36),
    yard(1.02, 0.88, 0.35),
    yard(1.08, 0.68, 0.34),
    yard(1.18, 0.49, 0.33),
    yard(1.4, 0.4, 0.32),
    yard(1.85, 0.41, 0.305),
    yard(2.3, 0.5, 0.29),
    yard(2.79, 0.6, 0.275),
    yard(3.05, 0.66, 0.2),
    yard(3.12, 0.84, 0.08),
    yard(2.98, 0.98, 0.02),
    yard(2.6, 1, 0.02),
    yard(2.1, 1.02, 0.02),
    yard(1.6, 1.07, 0.02),
    yard(1.2, 1.09, 0.02),
    yard(0.85, 1.05, 0.02),
    yard(0.52, 0.92, 0.02),
    yard(0.27, 0.68, 0.02),
    yard(0.15, 0.38, 0.02),
    yard(0.13, 0.08, 0.02),
    yard(0.13, -0.25, 0.02),
    yard(0.4, -0.6, 0.12),
    yard(0.9, -0.72, 0.28),
    yard(0.72, -0.5, 0.4),
];
const LINE = new CatmullRomCurve3(
    STOPS.map((stop) => new Vector3(...stop)),
    true,
);
const STEPS = 480;
export const ALICE_ROUTE: readonly Vector3[] = LINE.getSpacedPoints(STEPS).slice(0, STEPS);
const LENGTH = LINE.getLength();
const pointAt = (i: number): Vector3 =>
    ALICE_ROUTE[((i % STEPS) + STEPS) % STEPS] ?? LINE.points[0] ?? new Vector3();

type Place = { readonly x: number; readonly z: number };
// How far a place is in front of the wing, which faces along the main wall.
export const outOfWing = ({ x, z }: Place): number =>
    WING + (x - CORNER[0]) * 0.817 + (z - CORNER[1]) * 0.577;
// How far a place on the route is in front of the nearer wall, so that nothing shows inside.
export const outOf = (place: Place): number =>
    Math.min((place.x - CORNER[0]) * 0.577 - (place.z - CORNER[1]) * 0.817, outOfWing(place));

interface OnRoute {
    x: number;
    y: number;
    z: number;
    turn: number;
    climb: number;
}
const here: OnRoute = { x: 0, y: 0, z: 0, turn: 0, climb: 0 };
function onRoute(along: number, out: OnRoute): void {
    const at = ((((along / LENGTH) % 1) + 1) % 1) * STEPS;
    const [i, share] = [Math.floor(at), at % 1];
    const [from, to] = [pointAt(i), pointAt(i + 1)];
    out.x = from.x + (to.x - from.x) * share;
    out.y = from.y + (to.y - from.y) * share;
    out.z = from.z + (to.z - from.z) * share;
    const [before, after] = [pointAt(i - 2), pointAt(i + 3)];
    const [dx, dz] = [after.x - before.x, after.z - before.z];
    out.turn = Math.atan2(-dz, dx);
    out.climb = Math.atan2(after.y - before.y, Math.hypot(dx, dz));
}

// The stretch of the route that runs on the raised deck, and the one on the ground.
const outside = ALICE_ROUTE.map((_, i) => i).filter((i) => outOf(pointAt(i)) > -0.06);
const ON_DECK = outside.filter((i) => i < STEPS * 0.62 && pointAt(i).y > 0.15);
const ON_GROUND = outside.filter((i) => pointAt(i).y < 0.1);

const beside = (i: number, side: number, lift = 0): Point => {
    const [a, b, { y }] = [pointAt(i - 1), pointAt(i + 1), pointAt(i)];
    const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const { x, z } = pointAt(i);
    return [x - ((b.z - a.z) / long) * side, y + lift, z + ((b.x - a.x) / long) * side];
};
const every = (list: readonly number[], step: number) => list.filter((_, i) => i % step === 0);

const [LEAF, VINE, RAIL, SKY] = ['#2c5a48', '#a4cfae', '#5a5f60', '#8fd0dc'];

function addDeck(put: Put): void {
    const line = every(ON_DECK, 3);
    const edge = (side: number, lift: number) => line.map((i) => beside(i, side, lift));
    const [left, right] = [edge(-DECK_WIDE, -0.01), edge(DECK_WIDE, -0.01)];
    put(band(left, right), LEAF, [0, 0, 0]);
    put(band(edge(DECK_WIDE, -0.05), edge(-DECK_WIDE, -0.05)), '#1f4236', [0, 0, 0]);
    // A curly hem hangs from either side
    for (const side of [-1, 1]) {
        const [high, middle, low] = [
            edge(side * DECK_WIDE, 0.012),
            edge(side * (DECK_WIDE + 0.007), -0.03),
            edge(side * (DECK_WIDE + 0.012), -0.06),
        ];
        put(side > 0 ? band(high, middle) : band(middle, high), LEAF, [0, 0, 0]);
        put(side > 0 ? band(middle, low) : band(low, middle), VINE, [0, 0, 0]);
        for (const i of every(ON_DECK, 6)) {
            const [x, y, z] = beside(i, side * (DECK_WIDE + 0.008), 0.012);
            put(new SphereGeometry(0.02, 6, 4), VINE, [x, y, z]);
        }
    }
    for (const i of every(ON_DECK, 17)) {
        const [x, y, z] = beside(i, 0, -0.05);
        // Its legs keep clear of the track that runs under it
        if (ON_GROUND.some((j) => pointAt(j).distanceTo(new Vector3(x, pointAt(j).y, z)) < 0.12))
            continue;
        put(new CylinderGeometry(0.018, 0.03, y, 6), LEAF, [x, y / 2, z]);
    }
}

function addTrack(put: Put): void {
    for (const line of [ON_DECK, ON_GROUND]) {
        const runs = every(line, 3);
        for (const side of [-0.028, 0.028]) {
            runs.slice(1).forEach((i, j) => {
                const from = runs[j] ?? i;
                if (i - from > 3) return;
                addTimber(put, RAIL, beside(from, side, 0.004), beside(i, side, 0.004), 0.009);
            });
        }
    }
}

type Outline = readonly (readonly [across: number, up: number])[];
// A tall leaf with a wavy edge, and one lobed like an oak's.
const PLUME: Outline = [
    [0.05, 0],
    [0.2, 0.16],
    [0.3, 0.36],
    [0.24, 0.44],
    [0.27, 0.6],
    [0.17, 0.68],
    [0.17, 0.82],
    [0.07, 0.88],
    [0, 1],
];
const OAK: Outline = [
    [0.05, 0],
    [0.24, 0.12],
    [0.4, 0.3],
    [0.3, 0.4],
    [0.44, 0.6],
    [0.28, 0.64],
    [0.32, 0.86],
    [0.14, 0.82],
    [0, 1],
];

function leafShape(half: Outline, tall: number): ExtrudeGeometry {
    const shape = new Shape();
    const sides = [...half, ...half.toReversed().map(([x, y]) => [-x, y] as const)];
    const middles = sides.map(([x, y], i) => {
        const [nx, ny] = sides[(i + 1) % sides.length] ?? [x, y];
        return [((x + nx) / 2) * tall, ((y + ny) / 2) * tall] as const;
    });
    const [sx, sy] = middles.at(-1) ?? [0, 0];
    shape.moveTo(sx, sy);
    sides.forEach(([x, y], i) => {
        const [mx, my] = middles[i] ?? [x, y];
        shape.quadraticCurveTo(x * tall, y * tall, mx, my);
    });
    return new ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false, curveSegments: 2 });
}

interface GiantLeaf {
    readonly at: Point;
    readonly half: Outline;
    readonly tall: number;
    readonly colour: string;
    readonly scroll: string;
    readonly lean: number;
}
function addLeaf(
    put: Put,
    { at, half, tall, colour, scroll, lean }: GiantLeaf,
    turn: number,
): void {
    const stand = (piece: Parameters<NonNullable<Parameters<Put>[3]>>[0]) => {
        piece.rotation.set(0, turn, lean, 'YXZ');
    };
    put(leafShape(half, tall), colour, at, stand);
    const [c, s] = [Math.cos(lean), Math.sin(lean)];
    // Curls painted either side of the stem, on both faces
    const curls = [
        [0, 0.62, 0.075],
        [-0.12, 0.42, 0.08],
        [0.13, 0.4, 0.08],
        [0, 0.2, 0.06],
    ] as const;
    for (const [x, y, size] of curls) {
        const [across, up] = [(x * c - y * s) * tall, (x * s + y * c) * tall];
        const place = [
            at[0] + across * Math.cos(turn) + 0.008 * Math.sin(turn),
            at[1] + up,
            at[2] - across * Math.sin(turn) + 0.008 * Math.cos(turn),
        ] as const;
        put(new TorusGeometry(size * tall, 0.006 + 0.018 * tall, 3, 9, 5), scroll, place, stand);
    }
}

const [PINK, LILAC, PEACH, BLUE] = [
    ['#e06aa6', '#f3b4d2'],
    ['#a98ad2', '#6f4aa6'],
    ['#ecb694', '#b9755c'],
    ['#8fb0dc', '#5470b0'],
] as const;
// Along the wall, out from it, height of its foot, how tall, shape, colours and lean.
const LEAVES = [
    [-0.01, 0.5, 0, 0.4, PLUME, PINK, -0.12],
    [0.1, 0.82, 0, 0.4, PLUME, LILAC, 0.2],
    [0.3, 1, 0, 0.4, OAK, PEACH, 0.12],
    [0.64, 0.48, 0, 0.6, PLUME, BLUE, 0.05],
    [0.64, 0.12, 0, 0.62, PLUME, PINK, 0.1],
    [1.05, 0.3, 0, 0.5, OAK, LILAC, -0.12],
    [1.32, 0.66, 0, 0.42, OAK, PEACH, 0.05],
    [1.32, 0.18, 0, 0.6, PLUME, BLUE, -0.05],
    [1.62, 0.7, 0, 0.46, PLUME, PINK, -0.1],
    [1.75, 0.18, 0, 0.56, PLUME, LILAC, 0.1],
    [1.95, 0.74, 0, 0.4, OAK, BLUE, -0.12],
    [2.2, 0.24, 0, 0.5, OAK, PINK, 0],
    [2.32, 0.76, 0, 0.44, PLUME, LILAC, -0.08],
    [2.66, 1.24, 0, 0.5, PLUME, PEACH, 0.12],
    [0.4, 1.16, 0, 0.3, PLUME, LILAC, -0.1],
] as const;

// The mushroom that sells no tickets now, with the storybook open on its cap.
const MUSHROOM = yard(0.574, 1.333);
function addMushroom(put: Put): void {
    const [x, , z] = MUSHROOM;
    put(new CylinderGeometry(0.085, 0.125, 0.3, 11), '#e6b95c', [x, 0.15, z]);
    const cap = new SphereGeometry(0.21, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1);
    put(cap, '#d9a24a', [x, 0.29, z]);
    put(new CylinderGeometry(0.21, 0.1, 0.035, 14), '#f0d9a0', [x, 0.275, z]);
    around(7, (angle, i) => {
        const out = i % 2 ? 0.1 : 0.155;
        const at = [
            x + Math.sin(angle) * out,
            i % 2 ? 0.392 : 0.36,
            z + Math.cos(angle) * out,
        ] as const;
        put(new SphereGeometry(0.026, 6, 4), '#f4e2b0', at);
    });
    const turn = -0.6;
    for (const [side, colour] of [
        [-1, '#6fb0a0'],
        [1, '#f3ecd8'],
    ] as const) {
        const at = [
            x + side * 0.055 * Math.cos(turn),
            0.5,
            z - side * 0.055 * Math.sin(turn),
        ] as const;
        put(new BoxGeometry(0.11, 0.18, 0.02), colour, at, (page) => {
            page.rotation.y = turn + side * 0.35;
        });
    }
    // Blue leaves shade the way in
    for (const angle of [0.4, 1.5, 2.7]) {
        const at = [x + Math.sin(angle) * 0.24, 0.24, z + Math.cos(angle) * 0.24] as const;
        put(new SphereGeometry(0.1, 8, 4).scale(1, 0.16, 0.6), SKY, at, (leaf) => {
            leaf.rotation.y = angle;
        });
    }
}

// Round the queue and the flower bed, open where guests walk up to the cars.
const FENCES: readonly (readonly Point[])[] = [
    [yard(2.7, 1.16), yard(2.3, 1.18), yard(1.96, 1.2), yard(1.55, 1.24)],
    [yard(0.95, 1.2), yard(0.76, 1.3)],
    [yard(0.4, 1.17), yard(0.18, 0.98), yard(0.02, 0.7), yard(-0.02, 0.46)],
];
function addFence(put: Put, line: readonly Point[]): void {
    line.slice(1).forEach((to, i) => {
        const from = line[i] ?? to;
        for (const y of [0.05, 0.13])
            addTimber(put, SKY, [from[0], y, from[2]], [to[0], y, to[2]], 0.01);
        const count = Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.07);
        for (let share = 0; share < 1; share += 1 / count) {
            const [x, z] = [
                from[0] + (to[0] - from[0]) * share,
                from[2] + (to[2] - from[2]) * share,
            ];
            put(new BoxGeometry(0.008, 0.14, 0.008), SKY, [x, 0.07, z]);
        }
    });
}

interface Door {
    readonly at: Point;
    readonly colour: string;
    readonly wing?: true;
}
const DOORS: readonly Door[] = [
    { at: yard(0.42, 0.012, 0.51), colour: '#8d837a' },
    { at: yard(0.13, 0.012, 0.1), colour: '#6f665e' },
    { at: yard(2.778, 0.6, 0.35), colour: '#b9a27e', wing: true },
    { at: yard(2.778, 1, 0.1), colour: '#b9a27e', wing: true },
];
const FACE = Math.atan2(0.577, -0.817);
const WING_FACE = Math.atan2(0.817, 0.577);

// The doors, and the grey rock of the rabbit hole that they go down.
function addWayThrough(put: Put): void {
    for (const [along, out, y, size, tall] of [
        [-0.05, 0.05, 0.12, 0.13, 0.17],
        [-0.04, 0.24, 0.07, 0.1, 0.12],
        [0.29, 0.05, 0.1, 0.08, 0.13],
        [0.12, -0.01, 0.29, 0.17, 0.085],
        [0.63, 0.03, 0.2, 0.1, 0.23],
        [0.19, 0, 0.42, 0.09, 0.1],
    ] as const) {
        const [x, , z] = yard(along, out);
        const lump = new SphereGeometry(size, 8, 5).scale(1, tall / size, 0.85);
        put(lump, y > 0.25 ? '#978d83' : '#857b72', [x, y, z]);
    }
    for (const { at, colour, wing } of DOORS) {
        const facing = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = wing ? WING_FACE : FACE;
        };
        put(new BoxGeometry(0.24, 0.23, 0.03), colour, at, facing);
        const [ox, oz] = wing ? [0.817, 0.577] : [0.577, -0.817];
        const inner = [at[0] + ox * 0.01, at[1] - 0.01, at[2] + oz * 0.01] as const;
        put(new BoxGeometry(0.19, 0.19, 0.03), '#1c1420', inner, facing);
    }
    // Tall painted grass along the wall under the deck
    for (let along = 0.8; along < 2; along += 0.09) {
        const [x, , z] = yard(along, 0.02);
        const tall = 0.2 + ((along * 71) % 1) * 0.13;
        const colour = (along * 100) % 2 > 1 ? '#2f6a4a' : '#24503c';
        put(new BoxGeometry(0.05, tall, 0.02), colour, [x, tall / 2, z], (blade) => {
            blade.rotation.y = FACE;
        });
    }
}

function addFlowers(put: Put): void {
    const colours = ['#e24a8a', '#f4f0f4', '#e24a8a', '#f2c84a', '#b46ad0'];
    for (let i = 0; i < 46; i++) {
        const [along, out] = [1.2 + ((i * 0.755) % 1) * 1.3, 0.55 + ((i * 0.57) % 1) * 0.3];
        const [x, , z] = yard(along, out);
        put(new SphereGeometry(0.028, 5, 4), i % 3 ? (colours[i % 5] ?? LEAF) : '#4f8a45', [
            x,
            0.02,
            z,
        ]);
    }
}

export function addAlice(put: Put): void {
    addDeck(put);
    addTrack(put);
    LEAVES.forEach(([along, out, foot, tall, half, [colour, scroll], lean], i) =>
        addLeaf(
            put,
            { at: yard(along, out, foot), half, tall, colour, scroll, lean },
            FACE + ((i % 3) - 1) * 0.35,
        ),
    );
    addMushroom(put);
    FENCES.forEach((line) => addFence(put, line));
    addWayThrough(put);
    addFlowers(put);
}

export const aliceFootprints = (): readonly Flat[] => {
    const [x, , z] = MUSHROOM;
    const bounds = [
        yard(0, 0),
        yard(-0.12, 0.3),
        yard(0, 0.72),
        yard(0.17, 1),
        yard(0.4, 1.19),
        yard(1, 1.2),
        yard(1.96, 1.2),
        yard(2.75, 1.16),
        yard(2.75, 0),
    ];
    return [
        bounds.flatMap(([bx, , bz]) => [ALICE[0] + bx, ALICE[1] + bz]),
        circle(ALICE[0] + x, ALICE[1] + z, 0.14),
        // The rocks and the leaf at the corner, which stick out past the building
        ...(
            [
                [-0.05, 0.05, 0.14],
                [-0.04, 0.24, 0.11],
                [-0.01, 0.5, 0.13],
            ] as const
        ).map(([along, out, reach]) => {
            const [cx, , cz] = yard(along, out);
            return circle(ALICE[0] + cx, ALICE[1] + cz, reach);
        }),
    ];
};

const CATERPILLARS = 11;
const ROWS = 2;
const ROW = 0.105;
const CYCLE = { run: 34, rest: 6, ramp: 2 } as const;
const MOVING = CYCLE.run - CYCLE.ramp;
// Every run goes six places on, so that a car always stops where the riders get in.
const SPEED = (6 * LENGTH) / CATERPILLARS / MOVING;
const PLATFORM = yard(1.25, 1.09);
const LOADING =
    (ALICE_ROUTE.reduce(
        (best, { x, z }, i) =>
            Math.hypot(x - PLATFORM[0], z - PLATFORM[2]) <
            Math.hypot(pointAt(best).x - PLATFORM[0], pointAt(best).z - PLATFORM[2])
                ? i
                : best,
        0,
    ) /
        STEPS) *
    LENGTH;

// One row: the hump that its seat leans on, with an eye-shaped spot, and the floor in front.
function row(put: Put): void {
    put(new SphereGeometry(0.05, 10, 7).scale(0.8, 1.3, 1.02), '#ffffff', [-0.022, 0.05, 0]);
    put(new BoxGeometry(0.108, 0.038, 0.094), '#e8e0e4', [0.004, 0.024, 0]);
    put(new BoxGeometry(0.05, 0.022, 0.084), '#ffffff', [0.022, 0.05, 0]);
    for (const side of [-1, 1]) {
        const at = (x: number, out: number) => [x, 0.056, side * out] as const;
        const spot = new SphereGeometry(0.022, 8, 4).scale(0.72, 1.3, 0.35);
        put(spot, '#f2a53a', at(-0.022, 0.048));
        put(new SphereGeometry(0.011, 5, 3).scale(0.7, 1.3, 0.4), '#241a24', at(-0.02, 0.056));
    }
}
function riders(put: Put): void {
    for (const [side, shirt] of [
        [-0.022, '#4a78b8'],
        [0.022, '#d8584a'],
    ] as const) {
        put(new BoxGeometry(0.022, 0.044, 0.03), shirt, [0.022, 0.092, side]);
        put(new SphereGeometry(0.0135, 6, 4), '#d9a27c', [0.024, 0.127, side]);
    }
}
// The Caterpillar himself, sitting up at the front with his arms folded.
function leader(put: Put): void {
    put(new SphereGeometry(0.042, 9, 6).scale(1.1, 0.9, 1), '#ffffff', [0, 0.035, 0]);
    put(new SphereGeometry(0.03, 8, 6).scale(1, 1.2, 1), '#ffffff', [0.006, 0.085, 0]);
    put(new SphereGeometry(0.027, 8, 6), '#ffffff', [0.012, 0.13, 0]);
    put(new BoxGeometry(0.016, 0.014, 0.066), '#e8e0e4', [0.03, 0.088, 0]);
    for (const side of [-0.011, 0.011]) {
        put(new SphereGeometry(0.008, 5, 4), '#fdfdf6', [0.034, 0.137, side]);
        addTimber(put, '#e8e0e4', [0.008, 0.15, side], [0.022, 0.178, side * 1.9], 0.005);
    }
}

const COATS = ['#e88aa6', '#3f9a7a', '#b48ad4', '#ec9a4a'];
const coat = (caterpillar: number) => COATS[caterpillar % COATS.length] ?? '#e88aa6';

const GONE = new Matrix4().makeScale(0, 0, 0);
function poseAlong(out: Parameters<typeof spin>[0], along: number): void {
    onRoute(along, here);
    shift(out, here.x, here.y + 0.006, here.z);
    roll(spin(out, here.turn), here.climb);
    // Inside the building there is nothing to see, and its walls are too thin to hide a car
    if (outOf(here) < -0.04) out.multiply(GONE);
}

const alongOf = (caterpillar: number, turned: number) =>
    LOADING + (caterpillar / CATERPILLARS) * LENGTH + turned * SPEED;
const poseRow: Whirl['parts'][number]['pose'] = (out, i, { turned }) =>
    poseAlong(out, alongOf(Math.floor(i / ROWS), turned) - ((i % ROWS) + 0.85) * ROW);

export const ALICE_STOPS = {
    long: LENGTH,
    cars: CATERPILLARS,
    carLong: ROWS * ROW + 0.09,
    eachRun: MOVING * SPEED,
};

export const ALICE_WHIRL: Whirl = {
    ride: 'Alice in Wonderland',
    at: ALICE,
    reach: 2,
    top: 0.85,
    // They all wait together while the next riders get in.
    cycle: CYCLE,
    into: 10,
    parts: [
        {
            name: 'caterpillar rows',
            count: CATERPILLARS * ROWS,
            draw: row,
            colours: Array.from({ length: CATERPILLARS * ROWS }, (_, i) =>
                coat(Math.floor(i / ROWS)),
            ),
            pose: poseRow,
        },
        {
            name: 'caterpillar riders',
            count: CATERPILLARS * ROWS,
            draw: riders,
            pose: poseRow,
        },
        {
            name: 'caterpillars',
            count: CATERPILLARS,
            draw: leader,
            colours: Array.from({ length: CATERPILLARS }, (_, i) => coat(i)),
            pose: (out, i, { turned }) => poseAlong(out, alongOf(i, turned)),
        },
    ],
};
