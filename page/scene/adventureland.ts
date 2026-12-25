import type { Mesh } from 'three';

import type { Flat } from '../map/types';
import * as models from './adventureland-models';
import { WALL } from './architecture';
import { BOATHOUSE_FOOTPRINT, addJungleCruise } from './jungle-cruise';
import type { Uniforms } from './materials';
import { circle } from './outline';
import { createPieces, type Pieces } from './pieces';
import { QUEUE_BRIDGE } from './raised-ways';
import { addRow, rowFootprint, type Row } from './storefronts';
import { addUmbrella } from './umbrellas';

const { from, to } = QUEUE_BRIDGE;
const TEMPLE = [-14.08, -21.24] as const;
const TIKI = [-5.33, -28.2] as const;
const HIDEAWAY = [-4.75, -25.2] as const;

export const SHOPS: readonly Row[] = [
    {
        from: [-10.85, -27.4],
        to: [-9.35, -27.9],
        depth: 0.3,
        fronts: [
            {
                name: 'South Seas Traders',
                width: 1,
                storeys: 2,
                wall: '#7a6248',
                trim: '#d8cdb2',
                pattern: WALL.planks,
                balcony: true,
                awning: ['#8e6b52', '#857a6e'],
                roof: { kind: 'hip', colour: '#8d8579' },
            },
        ],
    },
    {
        // The River Belle Terrace, towards the river
        from: [-12.95, -29.2],
        to: [-14.25, -27.98],
        depth: 0.35,
        fronts: [
            {
                name: 'The cream house',
                width: 1,
                storeys: 2,
                wall: '#efe6cc',
                trim: '#f2eee0',
                pattern: WALL.planks,
                roof: { kind: 'hip', colour: '#7a6058' },
            },
            {
                name: 'The River Belle Terrace',
                width: 1.3,
                storeys: 2,
                wall: '#dda08a',
                trim: '#f2eee0',
                pattern: WALL.planks,
                gallery: { iron: '#f2eee0' },
                roof: { kind: 'hip', colour: '#7a6058' },
            },
            {
                name: 'The powder-blue house',
                width: 1,
                storeys: 2,
                wall: '#9ec0ca',
                trim: '#f2eee0',
                pattern: WALL.planks,
                roof: { kind: 'hip', colour: '#7a6058' },
            },
        ],
    },
    {
        // The same terrace, towards New Orleans Square
        from: [-14.88, -27.45],
        to: [-15.1, -26.4],
        depth: 0.35,
        fronts: [
            {
                name: 'The salmon corner',
                width: 1,
                storeys: 2,
                wall: '#dda08a',
                trim: '#f2eee0',
                pattern: WALL.planks,
                gallery: { iron: '#f2eee0' },
                roof: { kind: 'hip', colour: '#7a6058' },
            },
            {
                name: 'The blue corner',
                width: 1,
                storeys: 2,
                wall: '#9ec0ca',
                trim: '#f2eee0',
                pattern: WALL.planks,
                roof: { kind: 'hip', colour: '#7a6058' },
            },
        ],
    },
    {
        // The house beside the River Belle Terrace
        from: [-13.15, -26.45],
        to: [-12.55, -26.75],
        depth: 0.35,
        fronts: [
            {
                name: 'The white clapboard house',
                width: 1,
                storeys: 2.4,
                wall: '#ede8d6',
                trim: '#6e9a6a',
                pattern: WALL.planks,
                gallery: { iron: '#6e9a6a' },
                roof: { kind: 'gable', colour: '#c9705a' },
            },
        ],
    },
];

const box = (x0: number, z0: number, x1: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];

// Where the new models stand, so that no guest or tree stands inside one.
export function adventurelandFootprints(): readonly Flat[] {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const side = QUEUE_BRIDGE.width / 2 / Math.hypot(dx, dz);
    const [nx, nz] = [-dz * side, dx * side];
    return [
        ...SHOPS.map(rowFootprint),
        BOATHOUSE_FOOTPRINT,
        box(TIKI[0] - 0.85, TIKI[1] - 1.05, TIKI[0] + 0.85, TIKI[1] + 1.05),
        box(HIDEAWAY[0] - 0.8, HIDEAWAY[1] - 0.2, HIDEAWAY[0] + 0.8, HIDEAWAY[1] + 0.45),
        circle(...TEMPLE, 0.5),
        // The Treehouse
        circle(-14.2, -24.2, 0.75),
        [
            ...[from[0] + nx, from[1] + nz, to[0] + nx, to[1] + nz],
            ...[to[0] - nx, to[1] - nz, from[0] - nx, from[1] - nz],
        ],
    ];
}

const UMBRELLAS: readonly (readonly [x: number, z: number, colour: string])[] = [
    [-14.55, -28.75, '#edeadf'],
    [-14.2, -28.95, '#edeadf'],
    [-14.6, -28.4, '#edeadf'],
    [-14.95, -28.65, '#edeadf'],
    [-15.3, -27.75, '#edeadf'],
    [-15.55, -27.4, '#edeadf'],
    [-15.25, -27.3, '#edeadf'],
    [-15.5, -27.05, '#edeadf'],
    [-15.3, -26.8, '#edeadf'],
    [-15.42, -26.45, '#edeadf'],
    [-12.75, -26.15, '#c99a45'],
    [-12.35, -26.25, '#c99a45'],
    [-6.1, -26.2, '#b9743c'],
    [-5.95, -26.55, '#b9743c'],
];

function addEntrance(pieces: Pieces): void {
    const group = (x: number, z: number, turn: number) => pieces.group(x, z, 1, { turn });
    models.entranceArch(group(-4.4, -30.14, Math.PI / 2));
    models.entranceBridge(group(-4.85, -30.1, 0));
    models.juiceBar(group(-5.4, -30.25, 0.1));
    models.tikiRoom(group(...TIKI, Math.PI));
    models.hideaway(group(...HIDEAWAY, Math.PI));
    models.hut(group(-4.75, -26.9, Math.PI / 4));
    models.hut(group(-4.35, -26.35, 0));
    models.sail(group(-5.75, -25.95, 0.3), '#8d9a86');
    models.sail(group(-5.25, -26.2, 1.4), '#d8cba8');
}

function addBazaar(pieces: Pieces): void {
    const roof = 0.75;
    for (const [x, z, size] of [
        [-8.15, -29.2, 0.2],
        [-9, -28.75, 0.15],
        [-8.85, -29.85, 0.17],
    ] as const) {
        models.bazaarDome(pieces.group(x, z, 1, { base: roof }), size);
    }
    models.bazaarGate(pieces.group(-7.72, -29.15, 1, { turn: Math.PI / 2 + 0.2 }));
}

function addOutpost(pieces: Pieces): void {
    models.temple(pieces.group(...TEMPLE, 1, { turn: 0.78 }));
    models.truck(pieces.group(-11.42, -23.53, 1, { turn: Math.PI }));
    models.powerhouse(pieces.group(-11.8, -23.08));
    const turn = -Math.atan2(to[1] - from[1], to[0] - from[0]);
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
    models.queueBridge(pieces.group(...middle, 1, { turn }));
}

export function createAdventureland(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true });
    SHOPS.forEach((row) => addRow(pieces, row));
    addEntrance(pieces);
    addBazaar(pieces);
    addJungleCruise(pieces);
    addOutpost(pieces);
    models.hut(pieces.group(-12.2, -26.95, 1, { turn: 0.3 }));
    const put = pieces.group(0, 0);
    UMBRELLAS.forEach(([x, z, colour]) => addUmbrella(put, x, z, colour));
    return pieces.build(uniforms);
}
