import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox } from './boxes';
import { addBlockHouse } from './flat-roofs';
import type { Put } from './pieces';
import { addParasol, parasolFootprints } from './pool-deck';

type Spot = readonly [x: number, z: number];

const [WHITE, SAGE, SAND] = ['#f1efe8', '#aab0a8', '#d9bd92'];
const [SKY, ROYAL] = ['#79aee0', '#3355c4'];
const [UNDER, ROOF] = [0.72, 0.79];

// The flat roof over the food counter, slantwise below the PeopleMover's track.
const COUNTER: readonly Spot[] = [
    [14.76, -38.75],
    [16.24, -37.6],
    [15.83, -37.25],
    [14.3, -38.27],
];
// Two wavy roofs side by side, with a white beam between them.
const WINGS: readonly (readonly Spot[])[] = [
    [
        [15.75, -37.28],
        [17.95, -37.28],
        [17.72, -36.8],
        [17.68, -36.4],
        [15.75, -36.4],
    ],
    [
        [15.75, -36.3],
        [17.68, -36.3],
        [17.78, -35.85],
        [18, -35.45],
        [15.75, -35.45],
    ],
];
const DOMES: readonly Spot[] = [-36.84, -35.88].flatMap((z) =>
    [0, 1, 2, 3, 4].map((i): Spot => [16 + i * 0.38, z + (i % 2 ? 0.18 : -0.18)]),
);
const POSTS: readonly Spot[] = [
    [16.3, -36.84],
    [16.95, -36.84],
    [16.3, -35.88],
    [16.95, -35.88],
    [15.1, -38.25],
    [15.75, -37.6],
];
// The sand-coloured screen that curves round behind the stage.
const SCREEN: readonly Spot[] = [
    [18, -37.26],
    [18.3, -37.3],
    [18.1, -36.85],
    [18.02, -36.36],
    [18.1, -35.9],
    [18.3, -35.45],
    [18.03, -35.47],
    [17.82, -35.9],
    [17.74, -36.36],
    [17.8, -36.85],
];

const rows = (x: number, z: number, count: number, across: number): readonly Spot[] =>
    Array.from({ length: count }, (_, i) => [x + i * across, z]);

// Where the aerial photographs show the parasols round the terrace, and along the monorail's beam.
export const GRILL_PARASOLS: readonly (readonly [colour: string, spots: readonly Spot[]])[] = [
    [
        SKY,
        [
            ...rows(16.1, -35.15, 6, 0.31),
            ...rows(15.95, -34.87, 7, 0.31),
            ...rows(16.1, -34.59, 5, 0.31),
            [14.95, -34.95],
            [15.28, -35.05],
            [15.5, -34.78],
            [15.4, -34.45],
            [15.05, -34.4],
            [14.82, -34.65],
            ...rows(16.55, -37.62, 4, 0.33),
            ...rows(16.4, -38.02, 4, 0.34),
            [18.2, -37.75],
            [18.5, -37.55],
            [18.85, -37.4],
            [19.1, -37],
            [19.25, -36.6],
            ...rows(12.4, -39.4, 4, 0.3),
        ],
    ],
    [
        ROYAL,
        [
            [16.5, -38.72],
            [16.9, -38.76],
            [17.3, -38.8],
            [17.7, -38.85],
            [18.1, -38.95],
            [18.5, -39.05],
            [18.9, -39.2],
            [19.25, -39.35],
        ],
    ],
];

// The stage that rises out of the terrace.
const STAGE = { x: 18.72, z: -36.36 } as const;
function addStage(put: Put): void {
    const { x, z } = STAGE;
    put(new CylinderGeometry(0.5, 0.54, 0.12, 20), WHITE, [x, 0.06, z]);
    put(new CylinderGeometry(0.34, 0.5, 0.08, 20), '#b9d0e2', [x, 0.62, z]);
    for (const [out, down] of [
        [-0.25, -0.35],
        [0.25, -0.35],
        [0, 0.38],
    ] as const) {
        put(new ConeGeometry(0.045, 1.05, 4), WHITE, [x + out, 0.52, z + down]);
    }
}

export function addGalacticGrill(put: Put): void {
    for (const outline of [COUNTER, ...WINGS])
        addBlockHouse(put, { outline, from: UNDER, high: ROOF, wall: WHITE, roof: SAGE });
    addBox(put, WHITE, [15.75, 17.75], [UNDER, ROOF + 0.05], [-36.385, -36.315]);
    addBlockHouse(put, { outline: SCREEN, high: 0.86, wall: SAND, roof: SAND });
    for (const [x, z] of DOMES)
        put(new SphereGeometry(0.075, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), WHITE, [
            x,
            ROOF - 0.01,
            z,
        ]);
    for (const [x, z] of POSTS)
        put(new CylinderGeometry(0.03, 0.03, ROOF, 6, 1, true), WHITE, [x, ROOF / 2, z]);
    addStage(put);
    for (const [colour, spots] of GRILL_PARASOLS)
        spots.forEach(([x, z]) => addParasol(put, x, z, colour));
}

export const grillFootprints = (): readonly Flat[] => [
    SCREEN.flat(),
    ...parasolFootprints(GRILL_PARASOLS.flatMap(([, spots]) => spots).flat()),
];
