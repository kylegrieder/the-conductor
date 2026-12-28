import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    OctahedronGeometry,
    SphereGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox } from './boxes';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [LOG, STONE, AMBER, BULB] = ['#b8502a', '#b8b4a8', '#ffa838', '#ffd070'];
const [CREAM, BRICK, FRAME, IRON] = ['#e0d0a8', '#8a3a28', '#6a5a4a', '#2c2c2c'];

// Log posts on river stones, each with a lantern on its arm.
const LANTERNS = [
    [-13.45, 10.75],
    [-11.6, 9.95],
    [-10.62, 9.95],
    [-8.3, 10.25],
] as const;
const ARCH = { x: -9.4, z: 9.02, radius: 0.42, deep: 0.34 } as const;
const PYLON = { x: -8, z: 10 } as const;
const TOWER = { x: -10.86, z: 12.3, turn: 2.606 } as const;
const PUMPS = [
    [-10.3, 12.72],
    [-10.08, 12.85],
] as const;

function addLanterns(put: Put): void {
    for (const [x, z] of LANTERNS) {
        put(new CylinderGeometry(0.06, 0.08, 0.14, 7), STONE, [x, 0.07, z]);
        put(new CylinderGeometry(0.028, 0.034, 0.78, 6), LOG, [x, 0.5, z]);
        addTimber(put, LOG, [x - 0.05, 0.83, z], [x + 0.28, 0.83, z], 0.04);
        addTimber(put, LOG, [x, 0.66, z], [x + 0.16, 0.82, z], 0.024);
        put(new BoxGeometry(0.01, 0.07, 0.01), IRON, [x + 0.22, 0.79, z]);
        const lantern = new BoxGeometry(0.075, 0.1, 0.075);
        put(lantern, AMBER, [x + 0.22, 0.72, z], undefined, WALL.neon);
        put(new ConeGeometry(0.075, 0.04, 4).rotateY(Math.PI / 4), IRON, [x + 0.22, 0.785, z]);
    }
}

// The barrel roof before the hangar's doors, rimmed with bulbs.
function addArch(pieces: Pieces): void {
    const { x, z, radius, deep } = ARCH;
    const put = pieces.group(x, z);
    const spring = 0.3;
    const steps = 10;
    const at = (i: number, out: number) => {
        const angle = (i / steps) * Math.PI;
        return [Math.cos(angle) * out, spring + Math.sin(angle) * out * 0.8] as const;
    };
    for (let i = 0; i < steps; i++) {
        const [[x0, y0], [x1, y1]] = [at(i, radius), at(i + 1, radius)];
        const long = Math.hypot(x1 - x0, y1 - y0) + 0.012;
        const slab = new BoxGeometry(long, 0.03, deep);
        put(slab, '#4a5450', [(x0 + x1) / 2, (y0 + y1) / 2, 0], (piece) => {
            piece.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        });
    }
    for (let i = 0; i <= steps; i++) {
        const [bx, by] = at(i, radius);
        const bulb = new OctahedronGeometry(0.02);
        put(bulb, BULB, [bx, by, deep / 2 + 0.008], undefined, WALL.neon);
    }
    for (const side of [-1, 1]) {
        for (const post of [-0.13, 0.13])
            put(new BoxGeometry(0.04, spring + 0.01, 0.04), LOG, [side * radius, spring / 2, post]);
    }
}

function addPylon(pieces: Pieces): void {
    const put = pieces.group(PYLON.x, PYLON.z);
    put(new CylinderGeometry(0.09, 0.14, 0.42, 7), STONE, [0, 0.21, 0]);
    addBox(put, IRON, [-0.055, 0.055], [0.42, 0.44], [-0.055, 0.055]);
    addBox(put, AMBER, [-0.04, 0.04], [0.44, 0.53], [-0.04, 0.04], WALL.neon);
    addBox(put, IRON, [-0.055, 0.055], [0.53, 0.55], [-0.055, 0.055]);
}

// The chequered tower beside Humphrey's, with a wind sock.
function addCheckerTower(pieces: Pieces): void {
    const put = pieces.group(TOWER.x, TOWER.z, 1, { turn: TOWER.turn });
    for (const x of [-0.25, 0.25]) {
        for (const z of [-0.08, 0.08]) {
            put(new BoxGeometry(0.035, 1.12, 0.035), FRAME, [x, 0.56, z]);
        }
        addTimber(put, FRAME, [x, 0.02, 0.08], [-x, 0.38, 0.08], 0.022);
    }
    addBox(put, FRAME, [-0.29, 0.29], [0.42, 0.6], [-0.09, 0.115]);
    addBox(put, CREAM, [-0.26, 0.26], [0.45, 0.57], [0.1, 0.125]);
    const [columns, rows, size] = [6, 3, 0.09];
    addBox(put, CREAM, [-0.27, 0.27], [0.684, 0.946], [-0.1, 0.105]);
    for (let i = 0; i < columns * rows; i++) {
        const [column, row] = [i % columns, Math.floor(i / columns)];
        if ((column + row) % 2) continue;
        const [x, y] = [-0.27 + column * size, 0.68 + row * size];
        addBox(put, BRICK, [x - 0.004, x + size + 0.004], [y, y + size], [-0.108, 0.113]);
    }
    addBox(put, FRAME, [-0.31, 0.31], [1.1, 1.135], [-0.12, 0.12]);
    for (const x of [-0.18, 0, 0.18]) {
        addTimber(put, IRON, [x, 1.12, 0.1], [x, 1.1, 0.2], 0.01);
        put(new OctahedronGeometry(0.022), '#fff0d0', [x, 1.09, 0.2], undefined, WALL.neon);
    }
    put(new BoxGeometry(0.012, 0.2, 0.012), IRON, [0.27, 1.22, 0]);
    put(new ConeGeometry(0.035, 0.2, 7).rotateZ(-Math.PI / 2 - 0.2), '#e89030', [0.36, 1.29, 0]);
}

function addPumps(put: Put): void {
    for (const [x, z] of PUMPS) {
        put(new BoxGeometry(0.055, 0.17, 0.045), '#b02820', [x, 0.085, z]);
        const globe = new SphereGeometry(0.026, 6, 4);
        put(globe, '#fff0d0', [x, 0.19, z], undefined, WALL.neon);
    }
}

export function addAirfieldEntry(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addLanterns(put);
    addArch(pieces);
    addPylon(pieces);
    addCheckerTower(pieces);
    addPumps(put);
}

export const entryFootprints = (): readonly Flat[] => [
    ...LANTERNS.map(([x, z]) => circle(x, z, 0.1)),
    ...PUMPS.map(([x, z]) => circle(x, z, 0.05)),
    circle(PYLON.x, PYLON.z, 0.15),
    placed(TOWER, [
        [-0.3, -0.12],
        [0.3, -0.12],
        [0.3, 0.14],
        [-0.3, 0.14],
    ]),
    ...[-1, 1].map((side) => circle(ARCH.x + side * ARCH.radius, ARCH.z, 0.17)),
];
