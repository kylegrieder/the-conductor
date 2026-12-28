import {
    BoxGeometry,
    CylinderGeometry,
    DodecahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { climb, PARK_BRIDGE, YARD_BRIDGE, type RaisedWay } from './raised-ways';
import {
    addFence,
    addPlanks,
    addTimber,
    alongLine,
    beside,
    mitred,
    spaced,
    type Line,
    type Point,
} from './timber';

export const FOUNTAIN = { x: 4.47, z: -68.69 } as const;
export const DREAMING_TREE = { x: 4.1, z: -66.9 } as const;

const [BASIN, WATER, PETAL, SEPAL] = ['#d9bc82', '#4fc3e0', '#d9607a', '#6fb86a'];
const [BLACK, SKIN, RED, GOLD] = ['#1d1d20', '#f6dcc0', '#c8342e', '#e8b93a'];

// Two simple round-headed figures, one held up by the other on an orange ball.
function addFigures(put: Put): void {
    put(new SphereGeometry(0.075, 10, 7), '#e8923a', [0, 0.52, 0]);
    put(new CylinderGeometry(0.018, 0.022, 0.1, 6), BLACK, [0, 0.62, 0]);
    put(new CylinderGeometry(0.036, 0.03, 0.05, 8), RED, [0, 0.67, 0]);
    put(new SphereGeometry(0.034, 8, 6), BLACK, [0, 0.71, 0]);
    put(new SphereGeometry(0.042, 9, 7), SKIN, [0.01, 0.765, 0.012]);
    put(new SphereGeometry(0.043, 9, 7), BLACK, [0.01, 0.772, -0.006]);
    addTimber(put, BLACK, [0, 0.73, 0], [0.03, 0.86, 0], 0.016);
    put(new CylinderGeometry(0.02, 0.05, 0.05, 8), '#3a6fa8', [0.04, 0.87, 0]);
    put(new SphereGeometry(0.036, 9, 7), SKIN, [0.05, 0.925, 0.01]);
    put(new SphereGeometry(0.037, 9, 7), BLACK, [0.05, 0.931, -0.005]);
    addTimber(put, SKIN, [0.05, 0.89, 0], [-0.06, 0.92, 0.02], 0.012);
    put(new CylinderGeometry(0.02, 0.025, 0.04, 8), '#a9b0b6', [-0.075, 0.91, 0.02]);
}

function addFountain(put: Put): void {
    put(new CylinderGeometry(0.42, 0.46, 0.05, 24), BASIN, [0, 0.025, 0]);
    put(new CylinderGeometry(0.35, 0.33, 0.13, 24), BASIN, [0, 0.085, 0]);
    put(new CylinderGeometry(0.315, 0.315, 0.012, 24), WATER, [0, 0.153, 0]);
    put(new TorusGeometry(0.335, 0.022, 6, 24).rotateX(Math.PI / 2), '#e6cf9c', [0, 0.152, 0]);
    for (const angle of [0.9, 3, 5]) {
        const [x, z] = [Math.sin(angle) * 0.46, Math.cos(angle) * 0.46];
        put(new CylinderGeometry(0.15, 0.16, 0.06, 12), BASIN, [x, 0.03, z]);
        put(new CylinderGeometry(0.125, 0.125, 0.01, 12), WATER, [x, 0.063, z]);
    }
    put(new CylinderGeometry(0.05, 0.11, 0.2, 10), '#3a86b0', [0, 0.25, 0]);
    put(new CylinderGeometry(0.15, 0.05, 0.05, 8), SEPAL, [0, 0.355, 0]);
    put(new CylinderGeometry(0.2, 0.09, 0.1, 14), PETAL, [0, 0.42, 0], undefined, WALL.neon);
    around(7, (angle) => {
        const at = [Math.sin(angle) * 0.2, 0.468, Math.cos(angle) * 0.2] as const;
        put(new SphereGeometry(0.1, 8, 5), PETAL, at, (petal) => {
            petal.scale.set(0.95, 0.3, 1.05);
            petal.rotation.set(0.35, angle, 0, 'YXZ');
        });
        const fall = angle + 0.45;
        const [x, z] = [Math.sin(fall) * 0.26, Math.cos(fall) * 0.26];
        put(new BoxGeometry(0.012, 0.28, 0.012), '#cfeaf2', [x, 0.29, z]);
    });
    around(9, (angle, i) => {
        const at = [Math.sin(angle) * 0.25, 0.168, Math.cos(angle) * 0.25] as const;
        put(new SphereGeometry(0.032, 6, 4), ['#e8c84a', '#d99ac0', '#f0a868'][i % 3] ?? GOLD, at);
    });
    // Lamps under the water, which light the bowl from below
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.2, 0.16, Math.cos(angle) * 0.2] as const;
        put(new BoxGeometry(0.035, 0.012, 0.035), '#6a4cf0', at, undefined, WALL.neon);
    });
    addFigures(put);
}

// The shade tree of the park; no photograph of it was found, so it is only a broad crown.
function addDreamingTree(put: Put): void {
    put(new CylinderGeometry(0.07, 0.15, 0.55, 8), '#7a5a3c', [0, 0.27, 0]);
    around(4, (angle, i) => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        addTimber(put, '#7a5a3c', [0, 0.46, 0], [sin * 0.3, 0.72, cos * 0.3], 0.05);
        const crown = new DodecahedronGeometry(0.27);
        put(crown, i % 2 ? '#5e8a3a' : '#6c9a44', [sin * 0.26, 0.82 + (i % 2) * 0.08, cos * 0.26]);
    });
    put(new DodecahedronGeometry(0.3), '#75a34b', [0, 1.02, 0]);
    put(new TorusGeometry(0.26, 0.035, 5, 14).rotateX(Math.PI / 2), '#c9b08c', [0, 0.03, 0]);
}

const RAILS: readonly Line[] = [
    [
        [4.85, 0, -66.35],
        [4.66, 0, -66.9],
        [4.54, 0, -67.42],
        [4.3, 0, -67.72],
        [3.85, 0, -67.82],
    ],
    [
        [3.36, 0, -67.3],
        [3.34, 0, -66.85],
        [3.6, 0, -66.25],
        [4, 0, -65.98],
        [4.4, 0, -66.05],
    ],
];

// Blue lamp posts with white globes, along the lanes.
const LAMPS = [
    [5.35, -66.9],
    [4.95, -69.05],
    [3.55, -69],
    [2.7, -69.05],
    [0.3, -69.9],
    [-1.55, -69.72],
    [6.25, -65.2],
    [6.85, -67.6],
    [5.45, -65],
    [-2.2, -69.72],
] as const;

// One tall globe between two that hang from curled arms.
function addLamp(put: Put): void {
    put(new CylinderGeometry(0.035, 0.045, 0.06, 6), '#2f6f85', [0, 0.03, 0]);
    put(new CylinderGeometry(0.014, 0.02, 0.32, 5, 1, true), '#2f6f85', [0, 0.2, 0]);
    put(new SphereGeometry(0.03, 5, 3), '#2f6f85', [0, 0.24, 0]);
    put(new SphereGeometry(0.05, 7, 5), '#ffd98a', [0, 0.41, 0], undefined, WALL.neon);
    for (const side of [-1, 1]) {
        addTimber(put, '#2f6f85', [0, 0.27, 0], [side * 0.075, 0.3, 0], 0.012);
        const globe = new SphereGeometry(0.036, 6, 4);
        put(globe, '#ffd98a', [side * 0.085, 0.332, 0], undefined, WALL.neon);
    }
}

function addFootbridge(put: Put, way: RaisedWay, deck: string, rail: string): void {
    const flat = spaced(
        way.line.map(([x, z]): Point => [x, 0, z]),
        0.2,
    );
    const ahead = flat.map(([x, , z], i) => {
        const [px, , pz] = flat[i - 1] ?? [x, 0, z];
        return Math.hypot(x - px, z - pz);
    });
    const total = ahead.reduce((sum, step) => sum + step, 0);
    let along = 0;
    const line = flat.map(([x, , z], i): Point => {
        along += ahead[i] ?? 0;
        return [x, climb(way, along, total) + 0.012, z];
    });
    addPlanks(put, deck, line, way.width, 0.03);
    for (const side of [-1, 1]) {
        const edge = mitred(line, side * (way.width / 2 - 0.01));
        alongLine(edge, ([ax, ay, az], [bx, by, bz]) =>
            addTimber(put, '#8a6a48', [ax, ay - 0.03, az], [bx, by - 0.03, bz], 0.025, 0.05),
        );
        addFence(put, edge, { colour: rail, height: 0.1, gap: 0.2, bars: 2, thick: 0.013 });
    }
}

// Small play pieces in Goofy's yard: a slide with its ladder, and a string of stacked barrels.
function addYard(put: Put): void {
    addTimber(put, '#e8a03a', [2.55, 0.012, -66.75], [2.32, 0.26, -66.42], 0.11, 0.025);
    for (const side of [-0.05, 0.05]) {
        put(new BoxGeometry(0.02, 0.3, 0.02), '#3a7fc0', [2.28 + side, 0.15, -66.34]);
    }
    for (const [x, z, colour] of [
        [1.55, -66.78, '#c0573a'],
        [1.75, -66.68, '#4e9e3e'],
        [0.35, -66.72, '#e8c84a'],
    ] as const) {
        put(new CylinderGeometry(0.07, 0.06, 0.13, 8), colour, [x, 0.065, z]);
        put(new CylinderGeometry(0.062, 0.062, 0.012, 8), '#8a6a48', [x, 0.132, z]);
    }
}

// Fat toy hydrants and post boxes at the kerb.
const HYDRANTS = [
    [6.62, -69.75],
    [7.25, -68.35],
] as const;
const POST_BOXES = [
    [6.6, -70.05],
    [7.2, -68.75],
] as const;
function addKerbToys(pieces: Pieces): void {
    for (const [x, z] of HYDRANTS) {
        const put = pieces.group(x, z);
        put(new CylinderGeometry(0.03, 0.036, 0.08, 8), RED, [0, 0.04, 0]);
        put(new SphereGeometry(0.032, 8, 5), GOLD, [0, 0.085, 0]);
        put(new BoxGeometry(0.1, 0.024, 0.024), GOLD, [0, 0.055, 0]);
    }
    for (const [x, z] of POST_BOXES) {
        const put = pieces.group(x, z, 1, { turn: -0.6 });
        put(new BoxGeometry(0.07, 0.1, 0.06), '#2f5fa8', [0, 0.05, 0]);
        put(new CylinderGeometry(0.035, 0.035, 0.06, 10).rotateX(Math.PI / 2), RED, [0, 0.1, 0]);
    }
}

export function addToontownPark(pieces: Pieces): void {
    addKerbToys(pieces);
    const put = pieces.group(0, 0);
    addFountain(pieces.group(FOUNTAIN.x, FOUNTAIN.z));
    addDreamingTree(pieces.group(DREAMING_TREE.x, DREAMING_TREE.z));
    RAILS.forEach((line) =>
        addFence(put, line, { colour: '#a8d0d8', height: 0.12, gap: 0.16, thick: 0.014 }),
    );
    LAMPS.forEach(([x, z]) => addLamp(pieces.group(x, z)));
    addFootbridge(put, YARD_BRIDGE, '#c98a4a', '#3a7fc0');
    addFootbridge(put, PARK_BRIDGE, '#b98a5a', '#a8d0d8');
    addYard(put);
}

export const parkFootprints = (): readonly Flat[] => [
    circle(FOUNTAIN.x, FOUNTAIN.z, 0.5),
    circle(DREAMING_TREE.x, DREAMING_TREE.z, 0.28),
    ...LAMPS.map(([x, z]) => circle(x, z, 0.05)),
    ...[...HYDRANTS, ...POST_BOXES].map(([x, z]) => circle(x, z, 0.045)),
    ...RAILS.map((line) =>
        [...beside(line, 0.06), ...beside(line, -0.06).toReversed()].flatMap(([x, , z]) => [x, z]),
    ),
    circle(2.42, -66.58, 0.2),
    circle(1.65, -66.73, 0.18),
    circle(0.35, -66.72, 0.08),
    // The end posts of the bridge from the lane
    circle(2.05, -68.185, 0.04),
    [6.08, -70.15, 6.46, -70.15, 6.46, -69.94, 6.08, -69.94],
];
export const parkRoofs = (): readonly Flat[] => [
    circle(DREAMING_TREE.x, DREAMING_TREE.z, 0.6),
    PARK_BRIDGE.line.flatMap(([x, z]) => [x, z]),
];
