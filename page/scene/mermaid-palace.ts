import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { addBlockHouse } from './flat-roofs';
import { METRE } from './levels';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addRoofPlan } from './roof-units';
import { slopes } from './shapes';
import { addPlanks, type Line } from './timber';

const [CREAM, TRIM, WHITE] = ['#e8d6a0', '#f2ebd8', '#eceeec'];
const [BLUE, COPPER, GLASS] = ['#58a9d0', '#b98a5e', '#4f8f98'];

// The middle of its great arch.
export const FRONT = { x: -22.42, z: 33.05 } as const;
const BARREL = { reach: 1.18, foot: 8.6 * METRE, rise: 3.2 * METRE, long: 1.12 } as const;

// Half a drum on its edge, facing south, for arches and barrel roofs.
const arch = (radius: number, thick: number) =>
    new CylinderGeometry(radius, radius, thick, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(
        -Math.PI / 2,
    );

type Outline = readonly (readonly [number, number])[];
// The show building's low white roof, and the higher one that wraps round its western side.
const LOW: Outline = [
    [-23.75, 30],
    [-21.9, 29],
    [-21.1, 28.36],
    [-18.95, 28.36],
    [-18.95, 30.6],
    [-20.25, 31.92],
    [-23.75, 31.92],
];
const HIGH: Outline = [
    [-25.3, 29.72],
    [-24.2, 29.72],
    [-22, 28.42],
    [-21.12, 28.42],
    [-21.12, 29.1],
    [-21.95, 29.15],
    [-23.66, 30.1],
    [-23.66, 31.9],
    [-25.3, 31.9],
];

function addShowBuilding(put: Put): void {
    const wall = CREAM;
    const rim = '#cfc6ae';
    addBlockHouse(put, { outline: LOW, high: 7.6 * METRE, wall, roof: WHITE, rim });
    addBlockHouse(put, { outline: HIGH, high: 9.6 * METRE, wall, roof: WHITE, rim });
    addRoofPlan(put, {
        high: 7.6 * METRE,
        units: {
            // The walls and machines that stand between the ride's halls
            white: [
                [-22.4, 30.95, 0.3, 1.8, 0.38],
                [-20.9, 29.6, 1.8, 0.45, 0.27],
                [-19.16, 29.7, 0.1, 1.7, 0.17],
            ],
            patch: [[-22.98, 30.75, 0.34, 0.3, 0.16]],
        },
    });
    addRoofPlan(put, {
        high: 7.6 * METRE + 0.27,
        units: { patch: [[-20.85, 29.55, 0.9, 0.3, 0.05]] },
    });
    // The hall across the path to the river ride
    addRoofPlan(put, {
        high: 0.875,
        units: {
            patch: [[-16.33, 30.05, 0.05, 3.2, 0.03]],
            plant: [
                [-15.65, 28.95, 0.4, 0.6, 0.1],
                [-16.9, 31.5, 0.2, 0.2, 0.1],
                [-16.25, 31.5, 0.2, 0.2, 0.1],
            ],
        },
    });
}

const HIP_TOWERS = [
    { x: -19.3, z: 28.79, half: 0.4, eaves: 11.4, top: 13.2, roof: BLUE },
    { x: -25.95, z: 31.42, half: 0.34, eaves: 11.2, top: 12.7, roof: BLUE },
    { x: -24.24, z: 32.3, half: 0.32, eaves: 10, top: 12.4, roof: COPPER },
    { x: -20.58, z: 32.3, half: 0.32, eaves: 10, top: 12.4, roof: COPPER },
] as const;

function addHipTower(put: Put, { x, z, half, eaves, top, roof }: (typeof HIP_TOWERS)[number]) {
    const [low, high] = [eaves * METRE, top * METRE];
    addBox(put, TRIM, [x - half, x + half], [0, low], [z - half, z + half], WALL.arcade);
    const wide = half * 2 + 0.06;
    put(slopes(wide, high - low, wide, 0.3), roof, [x, (low + high) / 2, z]);
    put(new CylinderGeometry(0.1, 0.11, 0.06, 8), TRIM, [x, high + 0.03, z]);
    put(
        new SphereGeometry(0.13, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
        roof === BLUE ? COPPER : '#d9c9a8',
        [x, high + 0.06, z],
    );
    put(new ConeGeometry(0.02, 0.14, 5), '#d9a93f', [x, high + 0.25, z]);
}

// The great arch, which ends a blue barrel roof.
function addFront(pieces: Pieces): void {
    const put = pieces.group(FRONT.x, FRONT.z);
    const { reach, foot, rise, long } = BARREL;
    const flatten = rise / reach;
    const bow = (radius: number, thick: number) => arch(radius, thick).scale(1, flatten, 1);
    addBox(put, CREAM, [-reach, reach], [0, foot], [-long, 0.08], WALL.arcade);
    put(bow(reach + 0.02, long), BLUE, [0, foot, -long / 2]);
    put(bow(reach + 0.05, 0.14), TRIM, [0, foot, 0.04]);
    put(bow(reach - 0.06, 0.16), CREAM, [0, foot, 0.045]);
    put(arch(0.7, 0.14), TRIM, [0, 0.58, 0.05]);
    put(arch(0.6, 0.16), GLASS, [0, 0.57, 0.06]);
    put(new BoxGeometry(1.2, 0.54, 0.16), GLASS, [0, 0.31, 0.06]);
    for (const x of [-0.3, 0, 0.3]) {
        put(new BoxGeometry(0.025, 1.08, 0.02), TRIM, [x, 0.56, 0.15]);
    }
    put(new BoxGeometry(1.2, 0.025, 0.02), TRIM, [0, 0.58, 0.153]);
    // A shell on the keystone
    put(new SphereGeometry(0.13, 8, 5).scale(1.2, 1, 0.5), COPPER, [0, foot + rise, 0.1]);
    // The lower halls on both sides of it, behind the towers
    for (const [west, east] of [
        [-1.56, -reach],
        [reach, 1.46],
    ] as const) {
        const outline = rectangle([west, east], [-long, -0.06]);
        addBlockHouse(put, { outline, high: 7.2 * METRE, wall: CREAM, roof: WHITE });
    }
    const porch = rectangle([-4, -2.9], [-1.4, -0.85]);
    addBlockHouse(put, { outline: porch, high: 3.5 * METRE, wall: CREAM, roof: WHITE });
}

// The blue roofs of the walks along its front, by their middle lines.
const WALKS: readonly Line[] = [
    [
        [-26.55, 0.48, 31.2],
        [-26.55, 0.48, 32.25],
    ],
    [
        [-26.85, 0.5, 32.33],
        [-25.75, 0.5, 32.33],
        [-24.6, 0.5, 32.76],
        [-23.98, 0.5, 32.76],
    ],
    [
        [-20.94, 0.5, 32.74],
        [-20.35, 0.5, 32.7],
        [-19.75, 0.5, 32.5],
    ],
];
const WALK_POSTS = WALKS.flatMap((line) => line.map(([x, , z]) => [x, z] as const));

// The aquarium palace of The Little Mermaid.
export function addMermaidPalace(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addShowBuilding(put);
    addFront(pieces);
    HIP_TOWERS.forEach((tower) => addHipTower(put, tower));
    WALKS.forEach((line) => addPlanks(put, '#4f9fd2', line, 0.2, 0.03));
    for (const [x, z] of WALK_POSTS) {
        put(new BoxGeometry(0.04, 0.47, 0.04), TRIM, [x, 0.235, z]);
    }
}

export const palaceFootprints = (): readonly Flat[] => [
    placed({ ...FRONT, turn: 0 }, rectangle([-1.24, 1.24], [-0.1, 0.16])),
    // The first post stands against the palace itself
    ...WALK_POSTS.slice(1).map(([x, z]) => circle(x, z, 0.04)),
];

const walkRoofs = (): readonly Flat[] =>
    WALKS.flatMap((line) =>
        line.slice(1).map(([bx, , bz], i) => {
            const [ax, , az] = line[i] ?? [bx, 0, bz];
            const long = Math.hypot(bx - ax, bz - az) || 1;
            const [ox, oz] = [((az - bz) / long) * 0.12, ((bx - ax) / long) * 0.12];
            return [ax + ox, az + oz, bx + ox, bz + oz, bx - ox, bz - oz, ax - ox, az - oz];
        }),
    );

export const palaceRoofs = (): readonly Flat[] => [
    LOW.flat(),
    HIGH.flat(),
    ...HIP_TOWERS.map(({ x, z, half }) =>
        rectangle([x - half, x + half], [z - half, z + half]).flat(),
    ),
    ...walkRoofs(),
];
