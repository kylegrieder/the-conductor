import {
    BoxGeometry,
    BufferGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    SphereGeometry,
} from 'three';

import type { Put } from '../scene/pieces';
import { band } from '../scene/shapes';
import { addTimber } from '../scene/timber';

const [HULL, TRIM, GILT, SPAR] = ['#a5382c', '#2b2420', '#e0b24a', '#d9a63a'];
const [RAIL, PLANK] = ['#f0e4c4', '#8f7354'];
const [RED, WHITE] = ['#c7332f', '#f4eee0'];

// From the bow to the stern: how far along, how wide, and how high the rail runs.
const RIBS = [
    [1.05, 0.02, 0.46],
    [0.8, 0.17, 0.38],
    [0.4, 0.26, 0.32],
    [-0.1, 0.28, 0.31],
    [-0.5, 0.26, 0.42],
    [-0.95, 0.2, 0.62],
] as const;

function addHull(put: Put): void {
    for (const side of [-1, 1]) {
        const at = (share: number, wide: number) =>
            RIBS.map(([z, half, rail]) => [side * half * wide, rail * share, z]);
        const [low, water, middle, high] = [at(0, 0.6), at(0.48, 0.92), at(0.9, 1), at(1.04, 0.98)];
        const plank = (from: typeof low, to: typeof low): BufferGeometry =>
            side < 0 ? band(from, to) : band(to, from);
        put(plank(low, water), TRIM, [0, 0, 0]);
        put(plank(water, middle), HULL, [0, 0, 0]);
        put(plank(middle, high), RAIL, [0, 0, 0]);
    }
    put(new BoxGeometry(0.38, 0.62, 0.03), HULL, [0, 0.31, -0.95]);
    put(new BoxGeometry(0.3, 0.13, 0.04), GILT, [0, 0.46, -0.96]);
    put(new BoxGeometry(0.44, 0.02, 1.2), '#a98256', [0, 0.27, 0.05]);
    put(new BoxGeometry(0.42, 0.2, 0.42), TRIM, [0, 0.36, -0.7]);
}

// A square sail in upright stripes, filled by a wind that never dropped.
function addSail(put: Put, [y, z]: readonly [number, number], wide: number, tall: number): void {
    const stripes = 9;
    for (let i = 0; i < stripes; i++) {
        const [a, b] = [i / stripes - 0.5, (i + 1) / stripes - 0.5];
        const corner = (x: number, up: number) => [
            x * wide * (1.15 - up * 0.2),
            up * tall,
            Math.cos(x * Math.PI) * Math.sin(up * Math.PI) * 0.14,
        ];
        const steps = [0, 0.25, 0.5, 0.75, 1];
        const strip = band(
            steps.map((up) => corner(a, up)),
            steps.map((up) => corner(b, up)),
        );
        const back = band(
            steps.map((up) => corner(b, up)),
            steps.map((up) => corner(a, up)),
        );
        for (const cloth of [strip, back]) put(cloth, i % 2 ? WHITE : RED, [0, y, z]);
    }
    put(new CylinderGeometry(0.012, 0.012, wide * 1.05, 5).rotateZ(Math.PI / 2), SPAR, [
        0,
        y + tall,
        z,
    ]);
}

function addFlag(put: Put, y: number, z: number): void {
    const flag = new BufferGeometry();
    const points = [0, 0, 0, 0, 0.14, 0, 0, 0.08, -0.26, 0, 0, 0, 0, 0.08, -0.26, 0, 0.14, 0];
    flag.setAttribute('position', new Float32BufferAttribute(points, 3));
    flag.computeVertexNormals();
    put(flag, TRIM, [0, y, z]);
}

// The wooden walkways that led aboard on both sides.
function addJetties(put: Put): void {
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.16, 0.03, 1.1), PLANK, [side * 0.42, 0.12, -0.25]);
        for (const z of [-0.75, -0.25, 0.25])
            put(new BoxGeometry(0.03, 0.3, 0.03), PLANK, [side * 0.49, 0.13, z]);
        put(new BoxGeometry(0.015, 0.015, 1.1), PLANK, [side * 0.49, 0.26, -0.25]);
    }
}

// Its three masts, with the sails that were set in the first years.
export function addPirateShip(put: Put): void {
    addHull(put);
    addJetties(put);
    for (const [z, top, wide] of [
        [0.52, 1.6, 0.62],
        [0, 1.9, 0.78],
        [-0.6, 1.6, 0.5],
    ] as const) {
        addTimber(put, SPAR, [0, 0.2, z], [0, top, z], 0.026);
        for (let up = 0.44; up < top - 0.1; up += 0.3)
            put(new CylinderGeometry(0.017, 0.017, 0.09, 6), TRIM, [0, up, z]);
        addSail(put, [0.62, z + 0.04], wide, (top - 0.62) * 0.46);
        addSail(put, [0.62 + (top - 0.62) * 0.54, z + 0.04], wide * 0.74, (top - 0.62) * 0.32);
        addFlag(put, top - 0.1, z);
        for (const side of [-1, 1])
            addTimber(put, TRIM, [side * 0.25, 0.32, z - 0.1], [0, top * 0.82, z], 0.007);
    }
    addTimber(put, SPAR, [0, 0.42, 0.95], [0, 0.72, 1.55], 0.02);
    addTimber(put, TRIM, [0, 0.7, 1.52], [0, 1.4, 0.52], 0.007);
    put(new SphereGeometry(0.05, 7, 6), GILT, [0, 0.5, 1.07]);
    for (const side of [-1, 1])
        put(new CylinderGeometry(0.03, 0.03, 0.09, 6), GILT, [side * 0.14, 0.7, -0.98]);
}
