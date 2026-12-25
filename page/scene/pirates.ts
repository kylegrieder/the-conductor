import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, type Object3D } from 'three';

import type { Flat } from '../map/types';
import { addRailing } from './front-details';
import type { Pieces, Put } from './pieces';
import { OVAL, ovalPoint } from './raised-ways';
import { band, wedge } from './shapes';

type Spot = readonly [x: number, z: number];

const PINK = '#d8ada1';
const TERRACOTTA = '#bd8a72';
const IRON = '#66758f';
const RAIL = '#66727f';
const STUCCO = '#c99c7e';
const CREAM = '#e8dfd1';
const PAVING = '#c4ad8b';
const FRONT: Spot = [-17, -24.1];
const FLOOR = 0.52;
const STEPS = 32;
const SIDES = [-1, 1] as const;

function addArch(put: Put, x: number, y: number, z: number, wide: number, colour: string): void {
    const arch = new CylinderGeometry(wide / 2, wide / 2, 0.03, 10, 1, false, 0, Math.PI);
    put(arch.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), colour, [x, y, z]);
}

function addDoor(put: Put, x: number, z: number): void {
    put(new BoxGeometry(0.24, 0.27, 0.03), '#d9cdb8', [x, 0.135, z]);
    addArch(put, x, 0.27, z, 0.24, '#d9cdb8');
    put(new BoxGeometry(0.19, 0.26, 0.04), '#66789a', [x, 0.13, z]);
    addArch(put, x, 0.265, z + 0.008, 0.19, '#cfc7a4');
}

function addWindow(put: Put, x: number, z: number): void {
    put(new BoxGeometry(0.12, 0.34, 0.02), CREAM, [x, FLOOR + 0.2, z]);
    put(new BoxGeometry(0.08, 0.3, 0.03), '#8fa0a6', [x, FLOOR + 0.19, z]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.055, 0.32, 0.03), '#7c8ba5', [x + side * 0.095, FLOOR + 0.19, z]);
    }
}

function addWalls(put: Put): void {
    put(new BoxGeometry(2.6, 0.48, 1.3), TERRACOTTA, [0, 0.24, -0.65]);
    put(new BoxGeometry(2.6, 0.8, 1.3), PINK, [0, 0.88, -0.65]);
    put(new BoxGeometry(1.04, 0.48, 0.34), TERRACOTTA, [0, 0.24, 0.16]);
    put(new BoxGeometry(1.04, 0.94, 0.34), PINK, [0, 0.95, 0.16]);
    put(new BoxGeometry(2.54, 0.02, 1.24), '#d3cbb8', [0, 1.29, -0.68]);
    put(new BoxGeometry(2.66, 0.05, 0.1), CREAM, [0, 1.28, -0.02]);
    put(new BoxGeometry(1.1, 0.05, 0.4), CREAM, [0, 1.42, 0.16]);
    put(new BoxGeometry(2.64, 0.04, 0.06), CREAM, [0, 0.49, 0.01]);
    for (const x of [-0.33, 0, 0.33]) {
        addDoor(put, x, 0.335);
        addWindow(put, x, 0.335);
    }
    for (const side of SIDES) {
        addDoor(put, side * 0.85, 0.01);
        addWindow(put, side * 0.7, 0.01);
        addWindow(put, side * 1.08, 0.01);
        const medal = new CylinderGeometry(0.07, 0.07, 0.03, 10).rotateX(Math.PI / 2);
        put(medal, CREAM, [side * 0.89, 1.14, 0.01]);
        // The arched dormers at the ends of the roof
        put(new BoxGeometry(0.22, 0.24, 0.2), CREAM, [side * 0.82, 1.4, -0.1]);
        addArch(put, side * 0.82, 1.52, 0.01, 0.24, CREAM);
        put(new BoxGeometry(0.1, 0.19, 0.03), '#8fa0a6', [side * 0.82, 1.41, 0.01]);
    }
}

function addTurret(put: Put): void {
    const z = -0.02;
    put(new BoxGeometry(0.5, 0.12, 0.44), CREAM, [0, 1.47, z]);
    put(new BoxGeometry(0.32, 0.3, 0.3), CREAM, [0, 1.66, z]);
    put(new BoxGeometry(0.15, 0.18, 0.02), '#7d8d96', [0, 1.63, z + 0.155]);
    addArch(put, 0, 1.73, z + 0.155, 0.17, '#f6f0e2');
    put(new CylinderGeometry(0.2, 0.21, 0.035, 10), CREAM, [0, 1.82, z]);
    const dome = new SphereGeometry(0.18, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    put(dome, '#8e5f66', [0, 1.83, z]);
    put(new CylinderGeometry(0.03, 0.05, 0.08, 6), '#e8dfd1', [0, 2.03, z]);
    put(new CylinderGeometry(0.007, 0.007, 0.4, 4), '#e8e4d8', [0, 2.24, z]);
    put(new BoxGeometry(0.2, 0.05, 0.008), '#b8323a', [-0.1, 2.38, z]);
    put(new BoxGeometry(0.2, 0.05, 0.008), '#f2efe8', [-0.1, 2.33, z]);
    put(new BoxGeometry(0.08, 0.05, 0.012), '#34477a', [-0.04, 2.38, z]);
}

// The two-tiered iron balcony, with its three blue hoods and its oval sign.
function addBalcony(put: Put): void {
    const [near, far] = [0.33, 0.6];
    put(new BoxGeometry(1.2, 0.04, far - near + 0.02), IRON, [0, FLOOR, (near + far) / 2]);
    addRailing(put, RAIL, [0, FLOOR + 0.02, far - 0.01], 1.18);
    for (const x of [-0.58, -0.2, 0.2, 0.58]) {
        put(new BoxGeometry(0.026, 1.16, 0.026), IRON, [x, 0.58, far - 0.01]);
        for (const side of SIDES) {
            put(new SphereGeometry(0.026, 6, 4), '#fbf7ea', [x + side * 0.045, 0.34, far + 0.02]);
        }
    }
    put(new BoxGeometry(1.2, 0.05, 0.02), IRON, [0, 1.12, far]);
    put(new BoxGeometry(1.26, 0.04, 0.34), IRON, [0, 1.18, 0.47]);
    for (const side of SIDES) put(wedge(0.4, 0.11, 0.32), IRON, [side * 0.4, 1.19, 0.47]);
    const hood = new CylinderGeometry(0.2, 0.2, 0.32, 10, 1, false, 0, Math.PI);
    put(hood.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), IRON, [0, 1.19, 0.47]);
    addArch(put, 0, 1.2, 0.63, 0.26, '#26303f');
    const sign = new CylinderGeometry(0.2, 0.2, 0.03, 16).rotateX(Math.PI / 2).scale(1, 0.4, 1);
    put(sign, '#efe3c2', [0, FLOOR + 0.07, far + 0.025]);
    put(new BoxGeometry(0.24, 0.035, 0.01), '#6e4436', [0, FLOOR + 0.07, far + 0.045]);
}

// The stairs that sweep up from each end of the oval to the balcony, in map positions.
function stair(side: number): readonly (readonly [Spot, number])[] {
    const start: Spot = [OVAL.x + side * 1.62, OVAL.z + 0.02];
    const end: Spot = [FRONT[0] + side * 0.62, FRONT[1] - 0.46];
    const bend: Spot = [OVAL.x + side * 1.45, FRONT[1] - 0.34];
    return Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const mix = (k: 0 | 1) =>
            start[k] * (1 - t) ** 2 + bend[k] * 2 * t * (1 - t) + end[k] * t ** 2;
        return [[mix(0), mix(1)], FLOOR * t] as const;
    });
}

function addStairRail(put: Put, path: ReturnType<typeof stair>, edge: number): void {
    const line = path.map(([[x, z], height], i) => {
        const [[bx, bz], [ax, az]] = [path[i - 1]?.[0] ?? [x, z], path[i + 1]?.[0] ?? [x, z]];
        const long = Math.hypot(ax - bx, az - bz);
        return [x - ((az - bz) / long) * edge, height, z + ((ax - bx) / long) * edge] as const;
    });
    const lifted = (by: number) => line.map(([x, y, z]) => [x, y + by, z]);
    put(band(lifted(0.13), lifted(0.155)), RAIL, [0, 0, 0]);
    for (const [x, y, z] of line) {
        put(new BoxGeometry(0.014, 0.14, 0.014), RAIL, [x, y + 0.07, z]);
    }
}

function addStairs(put: Put): void {
    for (const side of SIDES) {
        const path = stair(side);
        path.slice(1).forEach(([to, height], i) => {
            const from = path[i]?.[0] ?? to;
            const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
            const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
            const long = Math.hypot(dx, dz) * 1.12;
            const turned = (piece: Object3D) => {
                piece.rotation.y = -Math.atan2(dz, dx);
            };
            put(new BoxGeometry(long, height, 0.24), '#cbc2b2', [x, height / 2, z], turned);
        });
        for (const edge of [-0.12, 0.12]) addStairRail(put, path, edge);
    }
}

const edgeAt = (edge: 'outer' | 'inner', lift: number, down = false) =>
    Array.from({ length: STEPS + 1 }, (_, i) => {
        const [[x, z], height] = ovalPoint((i / STEPS) * Math.PI, edge);
        return [x, down ? 0 : height + lift, z];
    });

// The raised half of the oval, with the court left open inside it.
function addOval(put: Put): void {
    const at = [0, 0, 0] as const;
    put(band(edgeAt('outer', 0.02), edgeAt('inner', 0.02)), PAVING, at);
    for (const edge of ['outer', 'inner'] as const) {
        put(band(edgeAt(edge, 0, true), edgeAt(edge, 0.03)), STUCCO, at);
        put(band(edgeAt(edge, 0.03), edgeAt(edge, 0.05)), CREAM, at);
        put(band(edgeAt(edge, 0.135), edgeAt(edge, 0.155)), RAIL, at);
        for (let i = 0; i <= STEPS * 2; i++) {
            const [[x, z], height] = ovalPoint((i / STEPS / 2) * Math.PI, edge);
            put(new BoxGeometry(0.012, 0.13, 0.012), RAIL, [x, height + 0.085, z]);
        }
    }
    // Archways into the court, seen from inside it
    for (const angle of [0.8, 1.57, 2.34]) {
        const [[x, z], height] = ovalPoint(angle, 'inner');
        const wide = 0.2;
        put(new BoxGeometry(wide, height * 0.75, 0.03), '#4b372e', [x, height * 0.38, z + 0.02]);
    }
}

// The fountain between two pineapple-topped piers, on the side towards the river.
function addNiche(put: Put): void {
    const z = OVAL.z - OVAL.outer[1];
    put(new BoxGeometry(0.34, 0.33, 0.06), '#96533f', [OVAL.x, 0.165, z - 0.02]);
    put(new BoxGeometry(0.1, 0.1, 0.03), '#4f7a68', [OVAL.x, 0.2, z - 0.06]);
    const bowl = new CylinderGeometry(0.14, 0.11, 0.06, 10, 1, false, Math.PI / 2, Math.PI);
    put(bowl, '#d9d0b8', [OVAL.x, 0.05, z - 0.04]);
    for (const side of SIDES) {
        const x = OVAL.x + side * 0.24;
        put(new BoxGeometry(0.14, 0.42, 0.14), STUCCO, [x, 0.21, z]);
        put(new BoxGeometry(0.17, 0.03, 0.17), '#c99a7c', [x, 0.43, z]);
        put(new SphereGeometry(0.045, 6, 5).scale(1, 1.4, 1), '#a9654c', [x, 0.5, z]);
    }
}

function addCourt(put: Put): void {
    const [a, b] = OVAL.inner;
    const floor = new CylinderGeometry(1, 1, 0.02, 28).scale(a + 0.02, 1, b + 0.02);
    put(floor, '#cbb594', [OVAL.x, 0.012, OVAL.z]);
    const z = OVAL.z - 0.12;
    put(new CylinderGeometry(0.17, 0.18, 0.08, 12), CREAM, [OVAL.x, 0.05, z]);
    put(new CylinderGeometry(0.14, 0.14, 0.02, 12), '#4c9aa8', [OVAL.x, 0.09, z]);
    put(new CylinderGeometry(0.03, 0.04, 0.16, 6), CREAM, [OVAL.x, 0.16, z]);
    put(new CylinderGeometry(0.08, 0.03, 0.03, 8), CREAM, [OVAL.x, 0.25, z]);
    put(new ConeGeometry(0.02, 0.08, 5), '#a9654c', [OVAL.x, 0.3, z]);
}

export function pirateFootprints(): readonly Flat[] {
    const [x, z] = FRONT;
    const arc = (edge: 'outer' | 'inner') =>
        Array.from({ length: 13 }, (_, i) => ovalPoint((i / 12) * Math.PI, edge)[0]);
    const strips = SIDES.map((side): Flat => {
        const path = stair(side).map(([spot]) => spot);
        const [near, far] = [-0.13, 0.13].map((off) =>
            path.map(([px, pz]): Spot => [px, pz + off]),
        );
        return [...(near ?? []), ...(far ?? []).toReversed()].flat();
    });
    return [
        [x - 1.3, z, x + 1.3, z, x + 1.3, z + 1.3, x - 1.3, z + 1.3],
        [x - 0.52, z - 0.33, x + 0.52, z - 0.33, x + 0.52, z, x - 0.52, z],
        [...arc('outer'), ...arc('inner').toReversed()].flat(),
        ...strips,
    ];
}

export function addPirates(pieces: Pieces): void {
    const front = pieces.group(...FRONT, 1, { turn: Math.PI });
    addWalls(front);
    addTurret(front);
    addBalcony(front);
    const put = pieces.group(0, 0);
    addStairs(put);
    addOval(put);
    addNiche(put);
    addCourt(put);
}
