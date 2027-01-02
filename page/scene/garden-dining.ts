import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox } from './boxes';
import { METRE } from './levels';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { band, prism, slopes, wedge } from './shapes';

const [CREAM, TRIM, COPPER] = ['#ecdcb8', '#f4ead2', '#93bda4'];
const [SALMON, ROSE] = ['#e0a888', '#e2c4c4'];

// Boardwalk Pizza & Pasta, turned with the kitchen street behind it.
export const DINER = { x: -40.4, z: 37.15, turn: 0.39 } as const;

// Each pavilion by its middle, its height in metres and the colour of its top.
export const PAVILIONS = [
    [-39.61, 35.56, 8, SALMON],
    [-39.38, 36.13, 8, SALMON],
    [-38.92, 37.34, 8, SALMON],
    [-38.67, 37.89, 8, SALMON],
    [-40.88, 36.06, 13, ROSE],
    [-39.92, 38.46, 13, ROSE],
] as const;
const WIDE = 0.44;
const HALF = WIDE * 0.43;

function addPavilion(pieces: Pieces, [x, z, metres, top]: (typeof PAVILIONS)[number]): void {
    const put = pieces.group(x, z, 1, { turn: DINER.turn });
    const eaves = (metres - 1.6) * METRE;
    const body = new BoxGeometry(HALF * 2, eaves, HALF * 2);
    put(body, CREAM, [0, eaves / 2, 0], undefined, WALL.arcade);
    put(slopes(WIDE * 1.04, 0.16, WIDE * 1.04, 0.2), top, [0, eaves + 0.1, 0]);
}

const KITCHEN = [
    [-1.3, -1.72],
    [-0.4, -1.5],
    [-0.4, 1.55],
    [-1.12, 0.62],
] as const;

// Two crossed gables of green copper, over the low flat roofs of the kitchen and the terrace.
function addDiner(pieces: Pieces): void {
    const put = pieces.group(DINER.x, DINER.z, 1, { turn: DINER.turn });
    const [eaves, low] = [7 * METRE, 5 * METRE];
    addBox(put, CREAM, [-0.44, 0.44], [0, eaves], [-1.62, 1.92], WALL.arcade);
    put(wedge(1.04, 3.4 * METRE, 3.7), COPPER, [0, eaves, 0.15]);
    addBox(put, CREAM, [-0.62, 1.02], [0, eaves], [-0.5, 0.5], WALL.arcade);
    put(wedge(1.2, 3.6 * METRE, 1.8).rotateY(Math.PI / 2), COPPER, [0.24, eaves, 0]);
    put(prism(KITCHEN, [0, low]), '#e4e2da', [0, 0, 0]);
    for (const [x, z] of [
        [-0.95, -0.7],
        [-0.85, -0.1],
        [-0.8, 0.5],
    ] as const)
        put(new BoxGeometry(0.24, 0.12, 0.3), '#a9aeae', [x, low + 0.06, z]);
    addBox(put, '#b9b8ae', [0.4, 0.78], [0, low], [-1.2, -0.45]);
    addBox(put, '#b9b8ae', [0.4, 0.78], [0, low], [0.45, 1.2]);
}

type Spot = readonly [x: number, z: number];
// The arcade by the water as lengths of roof, each with its western and its eastern edge.
const ARCADE: readonly { readonly west: readonly Spot[]; readonly east: readonly Spot[] }[] = [
    {
        west: [
            [-36.5, 32.9],
            [-36.86, 33.26],
            [-37.22, 33.74],
            [-37.42, 34.2],
        ],
        east: [
            [-36.24, 33.12],
            [-36.55, 33.45],
            [-36.87, 33.88],
            [-37.05, 34.32],
        ],
    },
    {
        west: [
            [-37.68, 34.78],
            [-37.94, 35.5],
            [-38.03, 36],
            [-38.06, 36.47],
        ],
        east: [
            [-37.24, 34.7],
            [-37.53, 35.5],
            [-37.64, 36],
            [-37.7, 36.5],
        ],
    },
    {
        west: [
            [-38.1, 36.78],
            [-38.11, 37.58],
        ],
        east: [
            [-37.7, 36.78],
            [-37.72, 37.58],
        ],
    },
];
export const ARCADE_EAVES = 3.7 * METRE;
const ARCADE_RIDGE = 4.7 * METRE;

function addArcade(put: Put): void {
    for (const { west, east } of ARCADE) {
        const line = (share: number, y: number) =>
            west.map(([x, z], i) => {
                const [ex, ez] = east[i] ?? [x, z];
                return [x + (ex - x) * share, y, z + (ez - z) * share] as const;
            });
        const [eaves, ridge] = [line(0, ARCADE_EAVES), line(0.26, ARCADE_RIDGE)];
        const far = line(1, ARCADE_EAVES);
        put(band(eaves, ridge), '#ecd3c6', [0, 0, 0]);
        put(band(ridge, far), COPPER, [0, 0, 0]);
        // The same roof from below
        put(band(far, eaves), TRIM, [0, 0, 0]);
    }
    for (const [x, z] of arcadeColumns())
        put(new CylinderGeometry(0.022, 0.028, ARCADE_EAVES, 4, 1, true), TRIM, [
            x,
            ARCADE_EAVES / 2,
            z,
        ]);
    // The gateway where a path crosses it
    addBox(put, '#b98a72', [-38.02, -37.6], [ARCADE_EAVES, ARCADE_EAVES + 0.05], [36.54, 36.74]);
}

export const arcadeColumns = (): readonly Spot[] =>
    ARCADE.flatMap(({ west, east }) =>
        west.flatMap(([x, z], i): readonly Spot[] => {
            const [ex, ez] = east[i] ?? [x, z];
            return [0.12, 0.88].map((share) => [x + (ex - x) * share, z + (ez - z) * share]);
        }),
    );

export function addGardenDining(pieces: Pieces): void {
    addDiner(pieces);
    PAVILIONS.forEach((pavilion) => addPavilion(pieces, pavilion));
    addArcade(pieces.group(0, 0));
}

const box = (x0: number, x1: number, z0: number, z1: number): readonly Spot[] => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
];

// The walls stand a little off their outlines on the map, so guests need these as well.
export const diningFootprints = (): readonly Flat[] => [
    ...[
        box(-0.44, 0.44, -1.62, 1.92),
        box(-0.62, 1.02, -0.5, 0.5),
        box(0.4, 0.78, -1.2, 1.2),
        KITCHEN,
    ].map((part) => placed(DINER, part)),
    ...PAVILIONS.map(([x, z]) => placed({ x, z, turn: DINER.turn }, box(-HALF, HALF, -HALF, HALF))),
    ...arcadeColumns().map(([x, z]) => circle(x, z, 0.03)),
];

export const diningRoofs = (): readonly Flat[] =>
    ARCADE.map(({ west, east }) => [...west, ...east.toReversed()].flat());
