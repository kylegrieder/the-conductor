import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox } from './boxes';
import { hallFootprints, addHall, METRE, type Hall } from './levels';
import { circle, placed } from './outline';
import type { Pieces } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';

// The square's streets all run at this angle.
const TURN = 0.6435;

// The bakery and the halls beside the water.
const WATERSIDE: Hall = {
    x: -9,
    z: 34.8,
    turn: TURN,
    wall: '#a8584a',
    windows: WALL.planks,
    levels: [
        ['pale', -2.2, -1.7, -1.05, -0.5, 4.2, 5.6],
        ['stone', -2.2, -1.7, -0.5, 0.5, 4.9],
        ['pale', -1.7, -1.3, -0.8, 0.3, 8.5, 9.8],
        ['white', -1.3, -0.97, -0.81, 0.75, 10.4, 12],
        ['steel', -0.97, -0.75, -0.85, 0.75, 12, 9],
        ['slate', -0.75, -0.6, -0.72, 0.75, 9, 8.1],
        ['pale', -1.7, -1.3, 0.3, 0.74, 5.7, 6.9],
        ['mint', -1.7, -0.6, 0.75, 1, 3.6],
        // The bakery's sign hangs on this front
        ['pale', -1.7, -0.2, 1, 1.1, 6.4],
        ['slate', -0.6, -0.2, 0.28, 1, 4.2],
        ['white', -0.6, -0.05, -0.7, 0.28, 9.3],
        ['tan', -0.88, -0.42, -1.1, -0.72, 6.8],
        ['tan', -0.07, 0.47, -1.05, -0.6, 9, 9.8],
        ['mint', 0.16, 0.48, -0.6, -0.2, 11.8],
        ['pale', 0.48, 1.2, -0.98, -0.45, 4.9],
        ['white', -0.05, 0.6, -0.5, 0.42, 9.6],
        ['white', 0.6, 1.35, -0.45, 0.41, 9.9, 9.1],
        ['tan', 1.2, 1.35, -1, -0.45, 9.2],
        ['white', 1.35, 1.62, -1.05, 0.83, 11.2, 11.9],
        ['steel', 1.62, 1.85, -1.02, 0.81, 10, 8.9],
        ['slate', 1.85, 2.05, -1, 0.81, 8.8, 8.1],
        ['mint', -0.05, 0.85, 0.42, 0.86, 5],
        ['mint', 0.85, 1.35, 0.41, 0.93, 8],
        ['steel', 2.05, 2.3, -0.45, 0, 7.7],
        ['mint', 2.05, 2.62, 0, 0.8, 7.9, 8.4],
    ],
};

// The halls across the street, with a sunken roof full of skylights.
const STREETSIDE: Hall = {
    x: -5.9,
    z: 36.6,
    turn: TURN,
    wall: '#c4ad84',
    windows: WALL.planks,
    levels: [
        ['pale', -2.15, -1.5, -1.5, 0.05, 3.5, 5.9],
        ['pale', -1.5, -1.07, -1.6, 0.15, 6.5, 7.7],
        ['steel', -1.07, -0.8, -1.58, -0.75, 7.2, 6.2],
        ['mint', -0.8, -0.36, -1.59, -0.76, 6.2, 7.6],
        ['white', -0.36, 0.35, -1.46, -0.55, 7, 7.8],
        ['white', -0.86, -0.36, -0.72, -0.34, 5.2],
        ['white', -1.5, -1.12, 0.15, 0.8, 8.2, 9],
        ['steel', -1.12, -0.95, 0.12, 0.79, 8.6, 8.2],
        ['teal', -2.2, -1.5, 0.05, 0.7, 5.4, 7.4],
        ['stone', -1.95, -0.86, 0.85, 1.25, 4.2],
        ['white', 0.35, 1.5, -1.5, -0.62, 7.2, 7.5],
        ['white', 1.5, 1.72, -1.49, -0.3, 8.4],
        ['tan', -0.15, 0.1, -0.45, 1.2, 5.9],
        ['white', 0.1, 1.74, -0.62, 1.25, 4.6],
        ['mint', 0.26, 0.64, -0.5, 0.28, 7],
        ['mint', 0.82, 1.08, -0.6, 0.36, 7.1],
        ['white', 1.5, 1.73, -0.3, 0.22, 7.2],
        ['steel', 1.74, 2.2, 0, 1.2, 6.2],
        ['tan', 0.35, 1.25, 1.35, 2, 4.1],
    ],
};

// Cocina Cucamonga and its neighbours, a row of old canneries.
const CANNERY: Hall = {
    x: -12.5,
    z: 39.9,
    turn: TURN,
    wall: '#d9c68c',
    windows: WALL.planks,
    levels: [
        ['pale', 0.1, 1.48, -1.5, -1, 9.4],
        ['mint', -0.5, 0.1, -1.68, -1.3, 3.4],
        ['steel', -1.15, -0.95, -1.45, -0.55, 8, 8.9],
        ['slate', -0.95, -0.8, -1.45, -0.55, 8.9, 8.2],
        ['steel', -0.8, -0.58, -1.45, -0.55, 8.2, 8.9],
        ['slate', -0.58, -0.25, -1.45, -0.55, 8.9, 8.1],
        ['white', -0.25, 0.65, -1, -0.3, 4.9],
        ['white', 0.65, 0.97, -0.68, -0.18, 8.9],
        ['steel', 0.97, 1.2, -0.68, -0.18, 9.1],
        ['steel', 0.05, 0.47, -0.3, 1.4, 7.8, 9],
        ['slate', 0.47, 0.6, -0.18, 1.39, 9, 8.2],
        ['grey', 0.6, 0.97, -0.06, 1.12, 8.1, 7.6],
        ['slate', 0.97, 1.25, 0, 1.36, 6.1, 5.1],
        ['white', -1.02, 0.05, -0.4, 1.38, 4.8],
        ['mint', -0.8, -0.46, 0.15, 1.1, 7.1],
        ['stone', -0.72, -0.5, -0.18, 0.15, 6.9],
        ['white', -0.45, 0.18, 1.4, 2, 5.1],
    ],
};

type Machines = readonly (readonly [Hall, readonly RoofPlan[]])[];
const MACHINES: Machines = [
    [
        WATERSIDE,
        [
            {
                high: 9.3 * METRE,
                units: {
                    patch: [[-0.18, -0.4, 0.14, 0.36, 0.08]],
                    plant: [[-0.42, 0, 0.12, 0.16, 0.05]],
                },
            },
            {
                high: 9.6 * METRE,
                units: {
                    brown: [[0.12, 0.24, 0.4, 0.1, 0.1]],
                    dark: [[0.45, 0.26, 0.16, 0.12, 0.05]],
                },
            },
            { high: 9.1 * METRE, units: { patch: [[1.05, 0.3, 0.3, 0.08, 0.08]] } },
        ],
    ],
    [
        STREETSIDE,
        [
            {
                high: 4.6 * METRE,
                units: {
                    white: [[1.45, -0.05, 0.16, 0.5, 0.06]],
                    plant: [
                        [0.45, 0.6, 0.2, 0.14, 0.09],
                        [0.92, 0.6, 0.26, 0.24, 0.06],
                        [1.45, 0.55, 0.16, 0.2, 0.09],
                        [1.45, 0.95, 0.16, 0.2, 0.09],
                    ],
                },
            },
            { high: 7.3 * METRE, units: { brown: [[0.68, -1.15, 0.1, 0.1, 0.32]] } },
            { high: 7.4 * METRE, units: { dark: [[1.12, -0.9, 0.16, 0.08, 0.04]] } },
        ],
    ],
    [
        CANNERY,
        [
            { high: 9.4 * METRE, units: { patch: [[0.95, -1.27, 0.4, 0.2, 0.05]] } },
            {
                high: 4.8 * METRE,
                units: {
                    patch: [[-0.2, 0.62, 0.12, 0.2, 0.16]],
                    dark: [[-0.12, 0.92, 0.1, 0.1, 0.05]],
                },
            },
        ],
    ],
];

// The blue canopy over the way in to the street.
const CANOPY = [
    [0.72, -1.88],
    [1.7, -1.88],
    [1.7, -1.46],
    [0.72, -1.46],
] as const;
const BLENDER = { x: -9.15, z: 37.4 } as const;

// Rita's Turbine Blender, a round white kiosk with a turbine on its roof.
function addBlender(pieces: Pieces): void {
    const put = pieces.group(BLENDER.x, BLENDER.z);
    put(new CylinderGeometry(0.31, 0.31, 0.56, 12), '#e6d9bd', [0, 0.28, 0]);
    put(new CylinderGeometry(0.33, 0.33, 0.1, 12), '#e07a35', [0, 0.52, 0]);
    put(new CylinderGeometry(0.1, 0.36, 0.14, 12), '#e4eae6', [0, 0.62, 0]);
    put(new CylinderGeometry(0.03, 0.03, 0.4, 6), '#c9ccce', [0, 0.85, 0]);
    for (const turn of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
        put(new BoxGeometry(0.44, 0.012, 0.07).rotateY(turn), '#e07a35', [0, 1.02, 0]);
    }
}

export function addFransokyoRoofs(pieces: Pieces): void {
    addBlender(pieces);
    const street = pieces.group(STREETSIDE.x, STREETSIDE.z, 1, { turn: TURN });
    addBox(street, '#4467b0', [0.72, 1.7], [0.68, 0.71], [-1.88, -1.46]);
    for (const x of [0.75, 1.67]) {
        addBox(street, '#2c3a5a', [x - 0.015, x + 0.015], [0, 0.69], [-1.86, -1.83]);
    }
    for (const [hall, plans] of MACHINES) {
        addHall(pieces, hall);
        const put = pieces.group(hall.x, hall.z, 1, { turn: hall.turn });
        for (const plan of plans) addRoofPlan(put, plan);
    }
}

// The other two stand on the outlines that the map gives them.
export const canneryFootprints = (): readonly Flat[] => [
    ...hallFootprints(CANNERY),
    placed(STREETSIDE, [
        [0.72, -1.88],
        [0.78, -1.88],
        [0.78, -1.8],
        [0.72, -1.8],
    ]),
    placed(STREETSIDE, [
        [1.64, -1.88],
        [1.7, -1.88],
        [1.7, -1.8],
        [1.64, -1.8],
    ]),
];
export const squareRoofs = (): readonly Flat[] => [
    placed(STREETSIDE, CANOPY),
    circle(BLENDER.x, BLENDER.z, 0.36),
    ...hallFootprints(WATERSIDE),
    ...hallFootprints(STREETSIDE),
];
