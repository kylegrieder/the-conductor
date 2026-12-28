import { BoxGeometry, CylinderGeometry, Vector3 } from 'three';

import { WALL } from './architecture';
import type { Put } from './pieces';
import { band, prism } from './shapes';
import { addFence, addTimber, type Point } from './timber';

const [HULL, WORKS, PANEL] = ['#8d9299', '#565b63', '#1d2025'];
const [CONCRETE, RUST, LAMP] = ['#8f8a7f', '#6b4a3a', '#ff4a2e'];
const SIDES = [-1, 1] as const;
const DECK = 0.1;

// The raised stage under the ship, traced on the aerial photograph as seen from its nose.
export const STAGE = [
    [-0.1, 0.75],
    [-0.45, 0.65],
    [-0.7, -0.05],
    [-0.45, -0.6],
    [-0.05, -0.8],
    [0.4, -0.9],
    [0.65, -0.75],
    [0.75, -0.1],
    [0.55, 0.6],
] as const;

interface Wing {
    // The corners by the hip and at the tip, each with the front one first.
    readonly hip: readonly [Point, Point];
    readonly tip: readonly [Point, Point];
    // How far back each strut starts along the hip, and ends along the tip.
    readonly struts: readonly (readonly [from: number, to: number])[];
}

const UPPER: Wing = {
    hip: [
        [0.52, 0.57, 0.36],
        [0.52, 0.57, -0.34],
    ],
    tip: [
        [0.24, 1.22, -0.18],
        [0.25, 1.18, -0.46],
    ],
    struts: [
        [0.32, 0.12],
        [0.68, 0.8],
    ],
};
const LOWER: Wing = {
    hip: [
        [0.52, 0.44, 0.3],
        [0.52, 0.44, -0.34],
    ],
    tip: [
        [0.27, DECK, 0.02],
        [0.27, DECK, -0.24],
    ],
    struts: [[0.5, 0.5]],
};

function addWing(put: Put, { hip, tip, struts }: Wing, side: number): void {
    const flip = ([x, y, z]: Point) => new Vector3(x * side, y, z);
    const [a, b, c, d] = [flip(hip[0]), flip(hip[1]), flip(tip[1]), flip(tip[0])];
    const out = b.clone().sub(a).cross(d.clone().sub(a)).setLength(0.008);
    const face = (corners: readonly Vector3[], by: Vector3) => {
        const [p, q, r, s] = corners.map((at) => at.clone().add(by).toArray());
        if (p && q && r && s) put(band([p, q], [s, r]), PANEL, [0, 0, 0]);
    };
    face([a, b, c, d], out);
    face([b, a, d, c], out.clone().negate());
    const beam = (from: Vector3, to: Vector3, width: number) =>
        addTimber(put, HULL, from.toArray(), to.toArray(), width, 0.034);
    beam(a, d, 0.05);
    beam(d, c, 0.045);
    beam(c, b, 0.045);
    for (const [from, to] of struts) beam(a.clone().lerp(b, from), d.clone().lerp(c, to), 0.032);
}

function addHip(put: Put, side: number): void {
    const x = side * 0.52;
    put(new BoxGeometry(0.1, 0.17, 0.74), HULL, [x, 0.505, 0]);
    put(new BoxGeometry(0.13, 0.09, 0.42), WORKS, [x, 0.505, -0.06]);
    put(new BoxGeometry(0.15, 0.05, 0.14), HULL, [x, 0.505, 0.12]);
    for (const y of [0.45, 0.56]) {
        const cannon = new CylinderGeometry(0.014, 0.022, 0.26, 6).rotateX(Math.PI / 2);
        put(cannon, WORKS, [x + side * 0.03, y, 0.46]);
        const muzzle = new CylinderGeometry(0.018, 0.018, 0.05, 6).rotateX(Math.PI / 2);
        put(muzzle, '#a08872', [x + side * 0.03, y, 0.6]);
    }
    addTimber(put, HULL, [side * 0.2, 0.5, -0.06], [x, 0.5, -0.06], 0.32, 0.09);
    addTimber(put, WORKS, [side * 0.27, 0.547, -0.06], [side * 0.45, 0.547, -0.06], 0.18, 0.012);
}

function addCabin(put: Put): void {
    const outline = [
        [-0.17, 0.42],
        [0.17, 0.42],
        [0.28, 0.16],
        [0.25, -0.36],
        [-0.25, -0.36],
        [-0.28, 0.16],
    ] as const;
    put(prism(outline, [0.4, 0.53], 0.74), HULL, [0, 0, 0]);
    put(prism(outline, [0.53, 0.575]).scale(0.8, 1, 0.8), HULL, [0, 0, -0.03]);
    put(prism(outline, [0.575, 0.6]).scale(0.42, 1, 0.6), WORKS, [0, 0, -0.06]);
    put(new BoxGeometry(0.29, 0.022, 0.02), LAMP, [0, 0.515, 0.418], undefined, WALL.neon);
    for (const side of SIDES) {
        const window = [side * 0.223, 0.515, 0.3] as const;
        put(
            new BoxGeometry(0.02, 0.02, 0.14),
            LAMP,
            window,
            (strip) => {
                strip.rotation.y = side * -0.4;
            },
            WALL.neon,
        );
        for (const z of [0.12, -0.24])
            addTimber(put, WORKS, [side * 0.13, DECK, z], [side * 0.13, 0.42, z], 0.03);
    }
    addTimber(put, WORKS, [0, DECK + 0.01, -0.62], [0, 0.42, -0.2], 0.2, 0.02);
}

function addStage(put: Put): void {
    put(prism(STAGE, [0, DECK]), CONCRETE, [0, 0, 0]);
    // Open at the back, where the performers come and go
    const rim = [STAGE[8], STAGE[0], STAGE[1], STAGE[2]].map(([x, z]): Point => [
        x * 0.97,
        DECK,
        z * 0.97,
    ]);
    addFence(put, rim, { colour: RUST, height: 0.1, gap: 0.2, thick: 0.014 });
    for (const [x, , z] of rim)
        put(
            new BoxGeometry(0.035, 0.03, 0.035),
            '#ff3030',
            [x, DECK + 0.12, z],
            undefined,
            WALL.neon,
        );
}

// Kylo Ren's TIE echelon, with its nose along z.
export function echelon(put: Put): void {
    addStage(put);
    addCabin(put);
    for (const side of SIDES) {
        addHip(put, side);
        addWing(put, UPPER, side);
        addWing(put, LOWER, side);
    }
}
