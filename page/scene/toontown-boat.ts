import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { placed } from './outline';
import { around, type Put } from './pieces';
import { band } from './shapes';
import { addTimber, type Point } from './timber';

const [HULL, RIM, CABIN, CAP] = ['#ede3c8', '#8a3f30', '#e8c84a', '#5fb8d0'];
const [RED, WHITE, BRASS, DARK] = ['#c8342e', '#f4f2ea', '#c9a23a', '#33261f'];

// The hull from its stern to its bow: how far along, how wide, and how high its rim stands.
const RIBS = [
    [-0.62, 0.17, 0.56],
    [-0.52, 0.29, 0.5],
    [-0.3, 0.34, 0.44],
    [0, 0.35, 0.44],
    [0.2, 0.33, 0.5],
    [0.42, 0.25, 0.62],
    [0.58, 0.12, 0.66],
    [0.66, 0.02, 0.68],
] as const;

function addHull(put: Put): void {
    for (const side of [-1, 1]) {
        const at = (share: number, up: number): Point[] =>
            RIBS.map(([z, half, rim]) => [side * half * share, rim * up, z]);
        const levels = [at(0.72, 0), at(0.95, 0.35), at(1, 0.7), at(0.97, 1)];
        levels.slice(1).forEach((upper, i) => {
            const lower = levels[i];
            if (lower) put(side > 0 ? band(upper, lower) : band(lower, upper), HULL, [0, 0, 0]);
        });
        const rim = at(0.98, 1);
        rim.forEach((to, i) => {
            const from = rim[i - 1];
            if (from) addTimber(put, RIM, from, to, 0.055, 0.075);
        });
        for (const z of [-0.36, -0.16, 0.2]) {
            const hole = new TorusGeometry(0.04, 0.013, 5, 10).rotateY(Math.PI / 2);
            put(hole, BRASS, [side * 0.345, 0.2, z]);
            put(new SphereGeometry(0.034, 6, 4), DARK, [side * 0.335, 0.2, z]);
        }
    }
    put(new BoxGeometry(0.34, 0.5, 0.03), HULL, [0, 0.27, -0.61]);
    put(new BoxGeometry(0.58, 0.02, 0.86), '#b98a5a', [0, 0.4, -0.12]);
    // The curl of the bow
    put(new TorusGeometry(0.07, 0.035, 6, 12).rotateY(Math.PI / 2), RIM, [0, 0.7, 0.6]);
    put(new BoxGeometry(0.03, 0.26, 0.15), DARK, [0.335, 0.13, 0.02]);
}

function addSuperstructure(put: Put): void {
    put(new CylinderGeometry(0.2, 0.24, 0.24, 14), CABIN, [0, 0.52, -0.14]);
    around(6, (angle) => {
        const at = [Math.sin(angle) * 0.215, 0.53, -0.14 + Math.cos(angle) * 0.215] as const;
        put(new SphereGeometry(0.045, 7, 5), DARK, at, (hole) => hole.scale.set(0.9, 1.3, 0.9));
    });
    // A sailor's cap: a wide soft crown on a narrower band
    put(new CylinderGeometry(0.3, 0.26, 0.06, 16), '#4a9fb8', [0, 0.66, -0.14]);
    put(new SphereGeometry(0.4, 16, 9), CAP, [0, 0.77, -0.17], (crown) => {
        crown.scale.set(0.95, 0.3, 1.15);
        crown.rotation.x = 0.1;
    });
    const [x, z] = [0.02, -0.3];
    [RED, WHITE, RED, WHITE, RED].forEach((colour, i) => {
        const half = 0.082 + Math.abs(i - 2) * 0.008;
        put(new CylinderGeometry(half, half, 0.045, 12), colour, [x, 0.9 + i * 0.045, z]);
    });
    put(new CylinderGeometry(0.115, 0.1, 0.03, 12), RED, [x, 1.12, z]);
}

function addMasts(put: Put): void {
    const masts = [
        [0, 0.36, 1.22],
        [0, -0.54, 1.12],
    ] as const;
    for (const [x, z, top] of masts) {
        put(new CylinderGeometry(0.011, 0.017, top - 0.4, 6), '#8a4a34', [x, (top + 0.4) / 2, z]);
        put(new SphereGeometry(0.024, 6, 5), BRASS, [x, top, z]);
    }
    addTimber(put, WHITE, [0, 1.2, 0.36], [0, 1.1, -0.54], 0.007);
    const colours = [RED, '#3a7fc0', WHITE, '#e8c84a', '#3a7fc0', RED, WHITE];
    colours.forEach((colour, i) => {
        const share = (i + 1) / (colours.length + 1);
        put(new BoxGeometry(0.01, 0.07, 0.055), colour, [
            0,
            1.16 - share * 0.1,
            0.36 - share * 0.9,
        ]);
    });
}

// Donald's boat, with its bow toward +z.
export function boat(put: Put): void {
    addHull(put);
    addSuperstructure(put);
    addMasts(put);
    for (const [x, z, size] of [
        [-0.32, -0.62, 0.16],
        [0.22, -0.74, 0.12],
        [-0.08, -0.76, 0.17],
    ] as const) {
        put(new SphereGeometry(size, 7, 5), '#7f97a8', [x, size * 0.96, z]);
    }
}

export const boatFootprint = ({ x, z, turn }: ResortMap['props'][number]): Flat =>
    placed({ x, z, turn }, [
        [-0.42, -0.85],
        [0.36, -0.85],
        [0.36, 0.2],
        [0.05, 0.7],
        [-0.05, 0.7],
        [-0.36, 0.2],
    ]);
