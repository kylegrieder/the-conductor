import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBell, addOnion, addPennant } from './bell-dome';
import { addWords } from './block-letters';
import { addBox, addPipe } from './boxes';
import { addBulbs, ringAt } from './bulb-strings';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { above, DECK } from './pier-level';
import { band, prism } from './shapes';
import { addFence, type Line } from './timber';
import { addUmbrella } from './umbrellas';
import { PIER_BRIDGE } from './waterfront-ways';

const [CREAM, TRIM, TEAL, NAVY] = ['#ede6d6', '#f4f1ea', '#2f94a6', '#27466b'];
const [GILT, PLUM, PAVING, IRON] = ['#c9a24a', '#8a2442', '#8e7e7c', '#2a2622'];

const ARCH = { x: -16.87, z: 39.95, half: 0.51 } as const;
// The two bell towers, one of which bears the name of the lounge behind it.
const TOWERS = [
    { x: -17.8, z: 41.05, pennant: '#2c6fb0', name: ['LAMPLIGHT', 'LOUNGE'] },
    { x: -15.98, z: 41, pennant: '#e8b830', name: [] },
] as const;
const TOWER_REACH = 0.34;

// The deck round the towers, level with the bridge that crosses it, and the way under the canopy.
const PLAZA = [
    [-17.4, 39.82],
    [-16.34, 39.82],
    [-15.22, 40.72],
    [-15.1, 41.4],
    [-18.55, 41.4],
    [-18.52, 40.72],
] as const;
const PASSAGE = [
    [-17.44, 41.4],
    [-16.08, 41.4],
    [-16.08, 43.35],
    [-17.44, 43.35],
] as const;
const PARASOLS = [
    [-16.02, 40.36],
    [-15.7, 40.62],
    [-16.32, 40.55],
] as const;

function addPlaza(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const outline of [PLAZA, PASSAGE])
        put(prism(outline, [0, DECK - 0.004]), PAVING, [0, 0, 0]);
    const rails: readonly Line[] = [
        [
            [-17.46, DECK, 39.84],
            [-18.5, DECK, 40.73],
            [-18.53, DECK, 41.38],
        ],
        [
            [-15.12, DECK, 41],
            [-15.24, DECK, 40.73],
            [-16.28, DECK, 39.84],
        ],
    ];
    for (const rail of rails)
        addFence(put, rail, { colour: IRON, height: 0.13, bars: 2, gap: 0.2, thick: 0.01 });
    const raised = pieces.group(0, 0, 1, { base: DECK });
    for (const [x, z] of PARASOLS) addUmbrella(raised, x, z, '#f0b72e', 0.13, 0.24);
}

function addTower(pieces: Pieces, { x, z, pennant, name }: (typeof TOWERS)[number]): void {
    const put = pieces.group(x, z);
    const [eaves, bell] = [above(2.9), above(3.9)];
    const wall = new CylinderGeometry(0.24, 0.25, eaves - DECK, 8);
    put(wall, CREAM, [0, (DECK + eaves) / 2, 0], undefined, WALL.arcade);
    put(new CylinderGeometry(0.262, 0.262, 0.05, 8, 1, true), TEAL, [0, DECK + 0.025, 0]);
    // The awning, with its fringe
    put(new CylinderGeometry(0.25, 0.335, 0.07, 8, 1, true), TEAL, [0, eaves + 0.005, 0]);
    put(new CylinderGeometry(0.337, 0.337, 0.018, 8, 1, true), TRIM, [0, eaves - 0.038, 0]);
    put(new CylinderGeometry(0.262, 0.25, bell - eaves - 0.03, 8), TEAL, [
        0,
        (eaves + bell) / 2,
        0,
    ]);
    put(new CylinderGeometry(0.272, 0.272, 0.022, 8), GILT, [0, bell - 0.01, 0]);
    addBell(put, [0, bell, 0]);
    addPennant(put, [0, bell + 0.82, 0], pennant);
    addBulbs(put, ringAt(0, eaves - 0.03, 0, 0.337));
    addBulbs(put, ringAt(0, bell + 0.01, 0, 0.27));
    if (name.length === 0) return;
    // The sign that stands out over the awning, towards the bridge
    const sign = { x, z, turn: Math.PI, across: 0, out: 0.33 };
    const board = pieces.group(x, z, 1, { turn: Math.PI });
    addBox(board, TEAL, [-0.21, 0.21], [bell - 0.05, bell + 0.11], [0.29, 0.32]);
    addBox(board, GILT, [-0.218, 0.218], [bell - 0.058, bell + 0.118], [0.285, 0.312]);
    name.forEach((line, i) =>
        addWords(pieces, sign, line, {
            gap: 0.042,
            base: bell + 0.036 - i * 0.07,
            colour: '#fbf3dc',
            height: 0.048,
            glow: true,
            flat: true,
        }),
    );
}

const SIGN_HALF = 0.445;
// How high the sign's edges are along it, and how far a border reaches past them.
const signEdge = (past: number, z: number): readonly [low: Line, high: Line] => {
    const at = (rise: number, bow: number, out: number): Line =>
        Array.from({ length: 11 }, (_, i) => {
            const share = i / 5 - 1;
            const step = Math.abs(share) > 0.75 ? 0.028 : 0;
            const up = rise - bow * share * share - (out > 0 ? step : 0) + out;
            return [share * (SIGN_HALF + past), up, z];
        });
    return [at(above(3.15), 0.055, -past), at(above(5.05), 0.05, past)];
};

function addSignBoard(put: Put): void {
    const [backLow, backHigh] = signEdge(0.026, -0.03);
    const [frontLow, frontHigh] = signEdge(0.026, 0.03);
    put(band(frontLow, frontHigh), NAVY, [0, 0, 0]);
    put(band(backHigh, backLow), NAVY, [0, 0, 0]);
    put(band(frontHigh, backHigh), NAVY, [0, 0, 0]);
    put(band(backLow, frontLow), NAVY, [0, 0, 0]);
    const [low, high] = signEdge(0, 0.033);
    put(band(low, high), '#efe3c4', [0, 0, 0]);
    const [farLow, farHigh] = signEdge(0, -0.033);
    put(band(farHigh, farLow), '#efe3c4', [0, 0, 0]);
}

// The little desk lamp that hops along the top of the sign.
function addLuxo(put: Put): void {
    const top = above(5.05) + 0.026;
    const white = '#f3f1ec';
    put(new CylinderGeometry(0.035, 0.04, 0.014, 8), white, [0, top + 0.007, 0]);
    addPipe(
        put,
        white,
        [
            [0, top + 0.01, 0],
            [-0.03, top + 0.07, 0],
            [0.025, top + 0.125, 0],
        ],
        0.007,
        4,
    );
    const shade = new CylinderGeometry(0.018, 0.048, 0.055, 8, 1, true);
    put(shade, white, [0.03, top + 0.13, -0.02], (piece) => piece.rotateX(1.1));
    put(
        new SphereGeometry(0.018, 6, 4),
        '#ffe0a8',
        [0.03, top + 0.122, -0.035],
        undefined,
        WALL.neon,
    );
}

function addArch(pieces: Pieces): void {
    const put = pieces.group(ARCH.x, ARCH.z);
    const cap = above(4.5);
    for (const side of [-1, 1]) {
        const x = side * ARCH.half;
        addBox(put, CREAM, [x - 0.065, x + 0.065], [0, cap], [-0.065, 0.065]);
        for (const [low, high, out] of [
            [DECK, DECK + 0.05, 0.075],
            [above(2.9), above(3.1), 0.076],
            [cap, cap + 0.035, 0.082],
        ] as const)
            addBox(put, TEAL, [x - out, x + out], [low, high], [-out, out]);
        for (const face of [-0.069, 0.069])
            put(new BoxGeometry(0.05, 0.07, 0.004), GILT, [x, above(3.8), face]);
        addOnion(put, [x, cap + 0.045, 0], 0.72);
    }
    addSignBoard(put);
    for (const turn of [0, Math.PI])
        addWords(pieces, { x: ARCH.x, z: ARCH.z, turn, across: 0, out: 0.04 }, 'PIXAR PIER', {
            gap: 0.082,
            base: above(3.55),
            colour: PLUM,
            height: 0.115,
            glow: true,
        });
    // Scrolls hang below the sign on both sides of the ball
    for (const side of [-1, 1]) {
        for (const [out, size] of [
            [0.09, 0.03],
            [0.17, 0.026],
            [0.25, 0.022],
            [0.33, 0.017],
        ] as const) {
            const scroll = new TorusGeometry(size, 0.007, 3, 8, Math.PI * 1.5);
            put(scroll, NAVY, [side * out, above(2.95) - out * out * 0.28, 0], (piece) => {
                piece.rotation.z = side > 0 ? Math.PI : -Math.PI / 2;
            });
        }
    }
    put(new SphereGeometry(0.036, 8, 6), '#f0c02e', [0, above(2.95), 0]);
    addBox(
        put,
        '#cf2f3a',
        [-0.013, 0.013],
        [above(2.95) - 0.013, above(2.95) + 0.013],
        [-0.04, 0.04],
    );
    addLuxo(put);
}

export function addPierGateway(pieces: Pieces): void {
    addPlaza(pieces);
    addArch(pieces);
    TOWERS.forEach((tower) => addTower(pieces, tower));
}

const box = (x: number, z: number, wide: number, deep: number): Flat =>
    placed({ x, z, turn: 0 }, [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ]);
const [WEST_EDGE, EAST_EDGE] = [-1, 1].map(
    (side) => ARCH.x + side * (PIER_BRIDGE.width / 2 + 0.02),
) as [number, number];

export const gatewayFootprints = (): readonly Flat[] => [
    ...TOWERS.map(({ x, z }) => circle(x, z, TOWER_REACH)),
    ...[-1, 1].map((side) => box(ARCH.x + side * ARCH.half, ARCH.z, 0.17, 0.17)),
    // Guests keep to the bridge's line across the plaza, whose sides stand above the ground
    [-17.4, 39.82, WEST_EDGE, 39.82, WEST_EDGE, 43.3, -17.44, 43.3, -18.55, 41.4, -18.52, 40.72],
    [EAST_EDGE, 39.82, -15.22, 40.72, -15.1, 41.4, -16.08, 42.8, EAST_EDGE, 42.8],
];
export const gatewayRoofs = (): readonly Flat[] => [
    box(ARCH.x, ARCH.z, PIER_BRIDGE.width + 0.3, 0.3),
];
