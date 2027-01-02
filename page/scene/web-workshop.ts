import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, addPipe, rectangle, type Span } from './boxes';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';
import { addSail, sailPosts, sailRoof, type Sail } from './sails';
import { prism } from './shapes';
import { addTimber } from './timber';
import { addUmbrella } from './umbrellas';

const [BRICK, ROOF, RED, BLUE] = ['#8e4638', '#cdc8ba', '#b02c30', '#2e5aa8'];
const [IRON, STEEL] = ['#7a3a32', '#8e979c'];
export const LOW_ROOF = 0.72;

// The plans of the four roofs, from the lowest to the loft over the works.
const HALL: Block['outline'] = [
    [2.13, 20.88],
    [3.6, 21.54],
    [5.7, 23.64],
    [3, 26.38],
    [0.5, 25.13],
    [-0.1, 24.5],
    [-0.64, 23.74],
    [0.48, 22.24],
];
const THEATRE: Block['outline'] = [
    [3.6, 21.62],
    [5.3, 23.32],
    [3.1, 25.2],
    [1.5, 23.5],
];
const WORKS: Block['outline'] = [
    [5.68, 23.66],
    [5.86, 23.54],
    [6.22, 23.92],
    [6.46, 24.54],
    [5.02, 25.92],
    [5.4, 26.42],
    [5.22, 27.92],
    [4.5, 27.98],
    [3.14, 27.76],
    [2.4, 26.9],
    [2.98, 26.36],
];
const LOFT: Block['outline'] = [
    [3.4, 26.3],
    [4.6, 25.2],
    [4.95, 25.95],
    [4.9, 26.9],
    [3.9, 27.3],
];

const BLOCKS: readonly Block[] = [
    // The ride's broad hall
    {
        outline: HALL,
        high: LOW_ROOF,
        wall: '#b9a98e',
        roof: '#a3a4a0',
        rim: '#a99a84',
    },
    // The old theatre's hall, which stands over the rest of it
    {
        outline: THEATRE,
        from: LOW_ROOF,
        high: 1.2,
        wall: '#b9a98e',
        roof: ROOF,
        rim: '#a99a84',
    },
    // The brick works in front of it
    {
        outline: WORKS,
        high: 0.82,
        wall: BRICK,
        roof: '#b3ada2',
        windows: WALL.brick,
        rim: '#6f5148',
    },
    {
        outline: LOFT,
        from: 0.8,
        high: 1.02,
        wall: '#7d8388',
        roof: '#a4a8aa',
        windows: WALL.ribs,
    },
    // The shop across the way
    {
        outline: [
            [3.52, 29.3],
            [3.94, 28.92],
            [5.15, 29.13],
            [5.07, 29.88],
            [5.4, 30.1],
            [5.3, 30.8],
            [4.84, 30.6],
            [4.03, 30.82],
            [4.11, 30.13],
        ],
        high: 0.72,
        wall: '#97503f',
        roof: '#c4bbab',
        windows: WALL.brick,
        rim: '#6f5148',
    },
];

const PLANT_TURN = Math.PI / 4;
// What stands on each roof in the aerial photograph, and the taller walls that it keeps clear of.
export const WORKSHOP_ROOFS: readonly {
    readonly plan: RoofPlan;
    readonly on: Flat;
    readonly clear: readonly Flat[];
}[] = [
    {
        plan: {
            high: LOW_ROOF,
            turn: PLANT_TURN,
            units: {
                white: [
                    [1.83, 22, 1.7, 0.55, 0.12],
                    [0.3, 23.5, 0.4, 0.3, 0.14],
                    [2.4, 25.6, 0.3, 0.22, 0.12],
                ],
                tan: [
                    [4.72, 24.2, 0.36, 0.28, 0.24],
                    [5.12, 23.8, 0.36, 0.28, 0.2],
                ],
                patch: [[3.75, 25.12, 0.8, 0.16, 0.12]],
                plant: [
                    [0.68, 24.2, 0.45, 0.45, 0.16],
                    [1.35, 24.55, 0.2, 0.5, 0.12],
                ],
            },
        },
        on: flatOf(HALL),
        clear: [flatOf(THEATRE), flatOf(WORKS)],
    },
    {
        plan: {
            high: 0.82,
            turn: PLANT_TURN,
            units: {
                patch: [[5.56, 24.78, 1, 0.26, 0.12]],
                white: [[3.15, 26.75, 0.3, 0.22, 0.14]],
                plant: [[4.9, 27.25, 0.4, 0.3, 0.14]],
            },
        },
        on: flatOf(WORKS),
        clear: [flatOf(LOFT)],
    },
    {
        plan: {
            high: 1.02,
            turn: PLANT_TURN,
            units: {
                white: [[3.95, 26.15, 0.34, 0.26, 0.12]],
                glass: [[3.7, 26.4, 0.2, 0.26, 0.05]],
                plant: [[4.5, 25.75, 0.4, 0.2, 0.14]],
                patch: [[4.25, 26.65, 0.7, 0.16, 0.08]],
            },
        },
        on: flatOf(LOFT),
        clear: [],
    },
];

// Three white roofs of flat facets over the queue, one above the other where they overlap.
const SAILS: readonly Sail[] = [
    {
        colour: '#f4f4f2',
        rim: [
            [5.5, 0.44, 25.6],
            [5.86, 0.46, 25.28],
            [6.38, 0.42, 25.34],
            [6.3, 0.42, 25.78],
            [6.16, 0.4, 26],
            [5.96, 0.42, 25.96],
        ],
        top: [6, 0.54, 25.6],
        posts: [1, 2, 4],
    },
    {
        colour: '#f7f7f5',
        rim: [
            [5.46, 0.5, 26.4],
            [5.3, 0.5, 26.12],
            [5.34, 0.52, 25.8],
            [5.68, 0.54, 25.72],
            [6.36, 0.5, 26.5],
            [5.58, 0.5, 26.62],
        ],
        top: [5.7, 0.66, 26.1],
        posts: [2, 4],
    },
    {
        colour: '#f4f4f2',
        rim: [
            [5.58, 0.44, 26.52],
            [6.48, 0.44, 26.52],
            [6.74, 0.42, 26.86],
            [6.42, 0.42, 27.32],
            [6.24, 0.4, 27.4],
            [5.48, 0.42, 27.34],
        ],
        top: [6.05, 0.6, 26.95],
        posts: [2, 4, 5],
    },
];

// The lifting frame over the way in: its legs, and how high its beams run.
export const GANTRY = { x: 6.78, z: 27.58, turn: 0.736, half: 0.56, low: 0.8, high: 1.02 } as const;

function addGantry(put: Put): void {
    const { half, low, high } = GANTRY;
    for (const side of [-1, 1]) {
        const x = side * half;
        addBox(put, '#97503f', [x - 0.075, x + 0.075], [0, 0.2], [-0.075, 0.075]);
        addBox(put, '#c9bfae', [x - 0.085, x + 0.085], [0.2, 0.225], [-0.085, 0.085]);
        for (const z of [-0.04, 0.04])
            addBox(put, IRON, [x - 0.03, x + 0.03], [0.2, low], [z - 0.012, z + 0.012]);
        addBox(put, IRON, [x - 0.01, x + 0.01], [0.2, low], [-0.04, 0.04]);
        addBox(put, BLUE, [x - 0.06, x + 0.06], [low - 0.02, high], [-0.13, 0.13]);
    }
    for (const z of [-0.11, 0.11]) {
        for (const y of [low + 0.05, high - 0.02])
            addTimber(put, BLUE, [-half, y, z], [half, y, z], 0.035);
        for (let i = 0; i < 6; i++) {
            const [a, b] = [(i / 6) * 2 - 1, ((i + 1) / 6) * 2 - 1];
            const [from, to] = i % 2 ? [high - 0.02, low + 0.05] : [low + 0.05, high - 0.02];
            addTimber(put, BLUE, [a * half, from, z], [b * half, to, z], 0.018);
        }
    }
    for (const share of [-0.6, -0.2, 0.2, 0.6])
        addBox(
            put,
            BLUE,
            [share * half - 0.012, share * half + 0.012],
            [high - 0.035, high - 0.005],
            [-0.12, 0.12],
        );
    // The hoist, and the two boards that hang from it on cables
    addBox(put, '#24467f', [-0.11, 0.11], [high - 0.16, high - 0.01], [-0.09, 0.09]);
    for (const x of [-0.24, 0.24]) {
        addBox(put, '#e9ebeb', [x - 0.21, x + 0.21], [0.5, 0.62], [-0.02, 0.02]);
        addBox(put, RED, [x - 0.19, x + 0.19], [0.52, 0.6], [0.015, 0.026]);
        for (const dx of [-0.17, 0.17])
            addTimber(put, '#4a4f54', [x + dx, 0.61, 0], [x * 0.35, high - 0.15, 0], 0.01);
    }
}

// Four red exhaust plates, and the pipes that run from them over the roof.
function addPlant(put: Put): void {
    for (let i = 0; i < 4; i++) {
        const [x, z] = [4.62 + i * 0.13, 25.28 - i * 0.12];
        addBox(put, RED, [x - 0.02, x + 0.02], [0.78, 1.46 - i * 0.05], [z - 0.05, z + 0.05]);
        put(new CylinderGeometry(0.04, 0.04, 0.5, 6), STEEL, [x - 0.07, 1.04, z - 0.03]);
    }
    addPipe(
        put,
        STEEL,
        [
            [4.6, 0.78, 25.2],
            [4.6, 1.14, 25.2],
            [3.3, 1.14, 26.55],
            [3.3, 0.78, 26.55],
        ],
        0.05,
    );
    addPipe(
        put,
        '#c9a24a',
        [
            [5.4, 0.78, 24.5],
            [5.4, 0.98, 24.5],
            [6.05, 0.98, 24.4],
            [6.05, 0.78, 24.4],
        ],
        0.06,
    );
    addPipe(
        put,
        STEEL,
        [
            [2.75, 0.8, 27],
            [2.75, 1, 27],
            [3.6, 1, 27.6],
            [3.6, 0.78, 27.6],
        ],
        0.04,
    );
}

// Boxes on the roof, and what stands at the corner by the avenue.
function addCorner(put: Put): void {
    for (const { plan } of WORKSHOP_ROOFS) addRoofPlan(put, plan);
    // A red wall that leans out at the corner by the avenue
    put(
        prism(
            [
                [4.62, 27.86],
                [5.2, 27.32],
                [5.3, 27.96],
                [4.7, 28.04],
            ],
            [0, 0.96],
            1,
        ),
        RED,
        [0, 0, 0],
    );
    addBox(put, '#4d5156', [3.5, 3.86], [0, 0.4], [27.7, 27.9]);
}

const UMBRELLAS = [
    [6.5, 28.16],
    [7.3, 27.62],
] as const;

export function addWebWorkshop(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const block of BLOCKS) addBlockHouse(put, block);
    addPlant(put);
    addCorner(put);
    for (const sail of SAILS) addSail(put, sail);
    addGantry(pieces.group(GANTRY.x, GANTRY.z, 1, { turn: GANTRY.turn }));
    for (const [x, z] of UMBRELLAS) addUmbrella(put, x, z, '#8e2f3a', 0.2);
}

const leg = (side: number): Flat => {
    const x = side * GANTRY.half;
    const across: Span = [x - 0.09, x + 0.09];
    return placed(GANTRY, rectangle(across, [-0.09, 0.09]));
};

export const webFootprints = (): readonly Flat[] => [
    ...BLOCKS.filter(({ from }) => !from).map(({ outline }) => flatOf(outline)),
    [4.6, 27.8, 5.22, 27.28, 5.32, 27.98, 4.68, 28.06],
    ...SAILS.flatMap(sailPosts),
    leg(-1),
    leg(1),
    ...UMBRELLAS.map(([x, z]) => flatOf(rectangle([x - 0.08, x + 0.08], [z - 0.08, z + 0.08]))),
];
export const webRoofs = (): readonly Flat[] => [
    ...SAILS.map(sailRoof),
    placed(GANTRY, rectangle([-0.62, 0.62], [-0.13, 0.13])),
    ...UMBRELLAS.map(([x, z]) => flatOf(rectangle([x - 0.2, x + 0.2], [z - 0.2, z + 0.2]))),
];
