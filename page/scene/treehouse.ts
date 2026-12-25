import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    DodecahedronGeometry,
    IcosahedronGeometry,
    Vector3,
} from 'three';

import { addRailing } from './front-details';
import { around, type Put } from './pieces';
import { prow } from './shapes';

type Point = readonly [x: number, y: number, z: number];

const BARK = '#7d6e5c';
const WOOD = '#6a4f3a';
const STICK = '#8a7358';
const THATCH = '#8f8264';
const LEAVES = ['#53663a', '#495c35', '#5f7145', '#4f623c'] as const;
const UP = new Vector3(0, 1, 0);

// A round beam from one point to another.
export function addBeam(
    put: Put,
    colour: string,
    from: Point,
    to: Point,
    thick: number,
    thin = thick,
    sides = 5,
): void {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const along = b.clone().sub(a);
    const middle = a.clone().lerp(b, 0.5);
    const beam = new CylinderGeometry(thin, thick, along.length(), sides);
    put(beam, colour, [middle.x, middle.y, middle.z], (piece) => {
        piece.quaternion.setFromUnitVectors(UP, along.normalize());
    });
}

const LIMBS: readonly (readonly [from: Point, to: Point])[] = [
    [
        [0, 1.1, 0],
        [0.72, 1.85, 0.2],
    ],
    [
        [0, 1.15, 0],
        [-0.7, 1.8, 0.35],
    ],
    [
        [0, 1.05, 0],
        [0.4, 1.8, -0.68],
    ],
    [
        [0, 1.2, 0],
        [-0.45, 1.95, -0.6],
    ],
    [
        [0, 1.3, 0],
        [0.12, 2.25, 0.1],
    ],
    [
        [0, 1, 0],
        [0.1, 1.72, 0.8],
    ],
];

function addTree(put: Put): void {
    put(new CylinderGeometry(0.17, 0.3, 1.35, 9), BARK, [0, 0.67, 0]);
    around(6, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        addBeam(put, BARK, [x * 0.44, 0.04, z * 0.44], [x * 0.14, 0.55, z * 0.14], 0.07, 0.05);
    });
    // The crown, which carries the ride's sign and so has no gap here.
    put(new IcosahedronGeometry(0.3, 0).scale(1.2, 0.5, 1.2), LEAVES[1], [0.1, 2.05, -0.3]);
    LIMBS.forEach(([from, to], limb) => {
        addBeam(put, BARK, from, to, 0.095, 0.035, 6);
        // Small separate clumps, so that the limbs and huts show between them.
        around(4, (angle, i) => {
            const reach = i % 2 ? 0.3 : 0.22;
            const at = [
                to[0] + Math.sin(angle + limb) * reach,
                to[1] + 0.1 + (i % 3) * 0.09,
                to[2] + Math.cos(angle + limb) * reach,
            ] as const;
            const leaves = new IcosahedronGeometry(0.2 + ((i + limb) % 3) * 0.035, 0);
            const green = LEAVES[(i + limb) % LEAVES.length] ?? LEAVES[0];
            put(leaves.scale(1.15, 0.5, 1.15), green, at);
        });
    });
}

const DECKS: readonly (readonly [at: Point, size: number])[] = [
    [[0.42, 0.42, 0.34], 0.5],
    [[-0.42, 0.74, 0.3], 0.52],
    [[0.36, 1.06, -0.28], 0.52],
    [[-0.2, 1.42, -0.32], 0.44],
];

function addStairs(put: Put, from: Point, to: Point): void {
    addBeam(put, WOOD, from, to, 0.045, 0.045, 4);
    for (const side of [-0.07, 0.07]) {
        const over = ([x, y, z]: Point): Point => [x + side, y + 0.12, z + side];
        addBeam(put, STICK, over(from), over(to), 0.012, 0.012, 4);
    }
}

function addDecks(put: Put): void {
    for (const [[x, y, z], size] of DECKS) {
        put(new BoxGeometry(size, 0.045, size), WOOD, [x, y, z]);
        for (const side of [-1, 1]) {
            addRailing(put, STICK, [x, y + 0.02, z + (side * size) / 2], size);
            const turned: Put = (geometry, colour, [along, up, out], adjust) =>
                put(geometry.rotateY(Math.PI / 2), colour, [out, up, along], adjust);
            addRailing(turned, STICK, [z, y + 0.02, x + (side * size) / 2], size);
        }
        const foot = [x * 1.25, 0.01, z * 1.25] as const;
        addBeam(put, STICK, foot, [x * 1.1, y, z * 1.1], 0.022);
    }
    addStairs(put, [0.75, 0.05, 0.95], [0.5, 0.42, 0.6]);
    addStairs(put, [0.2, 0.44, 0.45], [-0.2, 0.74, 0.45]);
    addStairs(put, [-0.4, 0.76, 0.05], [0.12, 1.06, -0.3]);
    addStairs(put, [0.2, 1.08, -0.5], [-0.1, 1.42, -0.5]);
}

// Thatched rooms, and a cabin made from the stern of the family's wrecked ship.
function addHuts(put: Put): void {
    for (const [x, y, z] of [
        [0.4, 1.1, -0.3],
        [-0.22, 1.46, -0.34],
    ] as const) {
        put(new BoxGeometry(0.3, 0.22, 0.28), '#7a6148', [x, y + 0.11, z]);
        put(new BoxGeometry(0.1, 0.13, 0.3), '#3a2e26', [x, y + 0.1, z]);
        put(prow(0.48, 0.24, 0.44, 1.2), THATCH, [x, y + 0.2, z]);
        put(prow(0.4, 0.23, 0.48, 1.2), '#7f7358', [x, y + 0.215, z]);
    }
    const [x, y, z] = [-0.44, 0.78, 0.36];
    const hull = new CylinderGeometry(0.24, 0.1, 0.24, 8, 1).scale(1, 1, 1.25);
    put(hull, '#6e4434', [x, y + 0.02, z]);
    for (const up of [-0.05, 0.05, 0.13]) {
        const plank = new CylinderGeometry(0.23 + up * 0.55, 0.22 + up * 0.55, 0.015, 8, 1);
        put(plank.scale(1, 1, 1.25), '#4e2f25', [x, y + up, z]);
    }
    put(new BoxGeometry(0.34, 0.2, 0.38), '#7b4c39', [x, y + 0.23, z - 0.02]);
    for (const side of [-0.08, 0.08]) {
        put(new BoxGeometry(0.09, 0.12, 0.02), '#b9a65e', [x + side, y + 0.24, z + 0.18]);
    }
    put(prow(0.5, 0.2, 0.5, 1.15), THATCH, [x, y + 0.32, z - 0.02]);
    addBeam(put, '#5a4030', [x, y + 0.16, z + 0.26], [x - 0.12, y + 0.38, z + 0.78], 0.025, 0.012);
    // The crow's nest
    addBeam(put, '#5a4030', [0.1, 1.3, 0.2], [0.14, 2, 0.24], 0.018);
    put(new CylinderGeometry(0.1, 0.07, 0.12, 8), '#4f7a68', [0.13, 1.86, 0.23]);
}

function addWaterwheel(put: Put): void {
    const [x, y, z] = [-0.42, 0.33, 0.78];
    for (const side of [-0.07, 0.07]) {
        const rim = new CylinderGeometry(0.29, 0.29, 0.02, 14, 1, true).rotateZ(Math.PI / 2);
        put(rim, '#5b4a3a', [x + side, y, z]);
    }
    around(14, (angle) => {
        const at = [x, y + Math.cos(angle) * 0.29, z + Math.sin(angle) * 0.29] as const;
        put(new BoxGeometry(0.2, 0.035, 0.05), '#c79b33', at, (bucket) => {
            bucket.rotation.x = angle;
        });
    });
    around(4, (angle) => {
        put(new BoxGeometry(0.02, 0.54, 0.02), '#5b4a3a', [x, y, z], (spoke) => {
            spoke.rotation.x = angle / 2;
        });
    });
    addBeam(put, '#c79b33', [x + 0.16, 0.1, z - 0.12], [x + 0.2, 1.5, z - 0.42], 0.018);
}

function addRocks(put: Put): void {
    around(11, (angle, i) => {
        // The way in to the stairs stays open.
        if (i === 1 || i === 2) return;
        const at = [Math.sin(angle) * 0.92, 0.12, Math.cos(angle) * 0.92] as const;
        const rock = new DodecahedronGeometry(0.15 + (i % 3) * 0.03).scale(1.3, 0.65, 1);
        put(rock, i % 2 ? '#85837c' : '#75736c', at);
        const plant = new ConeGeometry(0.14, 0.2, 5);
        put(plant, '#4f7136', [at[0] * 0.8, 0.12, at[2] * 0.8]);
    });
}

// Adventureland Treehouse, facing the path along +z.
export function greattree(put: Put): void {
    addTree(put);
    addDecks(put);
    addHuts(put);
    addWaterwheel(put);
    addRocks(put);
}
