import type { Mesh } from 'three';

import type { Flat } from '../map/types';
import * as models from './adventureland-models';
import { WALL } from './architecture';
import { BOATHOUSE_FOOTPRINT, addJungleCruise } from './jungle-cruise';
import type { Uniforms } from './materials';
import { circle, placed } from './outline';
import { createPieces, type Pieces } from './pieces';
import { QUEUE_BRIDGE } from './raised-ways';
import { addAdventurelandRoofs } from './adventureland-roofs';
import { addRideHallRoofs } from './ride-hall-roofs';
import { addRow, rowFootprint, type Front, type Row } from './storefronts';
import { addUmbrella } from './umbrellas';

const { from, to } = QUEUE_BRIDGE;
const TEMPLE = [-14.08, -21.24] as const;
const TIKI = [-5.33, -28.38] as const;
const HIDEAWAY = [-5.02, -25.2] as const;

const clapboard = (name: string, wall: string, width = 1): Front => ({
    name,
    width,
    storeys: 2,
    wall,
    trim: '#f2eee0',
    pattern: WALL.planks,
    roof: { kind: 'hip', colour: '#7a6058' },
});
const [CREAM, SALMON, POWDER_BLUE] = ['#efe6cc', '#dda08a', '#9ec0ca'];

// The River Belle Terrace, a block of small houses with fronts on all its sides.
const RIVER_BELLE: readonly Row[] = [
    {
        // Towards the river
        from: [-12.95, -29.2],
        to: [-14.25, -27.98],
        depth: 0.85,
        fronts: [
            clapboard('The cream house', CREAM),
            {
                ...clapboard('The River Belle Terrace', SALMON, 1.3),
                gallery: { iron: '#f2eee0' },
            },
            clapboard('The powder-blue house', POWDER_BLUE),
        ],
    },
    {
        // The corner between them
        from: [-14.27, -27.95],
        to: [-14.87, -27.47],
        depth: 0.6,
        fronts: [clapboard('The cream corner', CREAM)],
    },
    {
        // Towards Frontierland
        from: [-12.17, -28.76],
        to: [-12.92, -29.2],
        depth: 0.6,
        fronts: [clapboard('The powder-blue end', POWDER_BLUE)],
    },
    {
        // Towards New Orleans Square
        from: [-14.88, -27.45],
        to: [-15.1, -26.4],
        depth: 0.8,
        fronts: [
            { ...clapboard('The salmon corner', SALMON), gallery: { iron: '#f2eee0' } },
            clapboard('The blue corner', POWDER_BLUE),
        ],
    },
    {
        // Towards the Treehouse
        from: [-14.9, -26.12],
        to: [-13.2, -26.12],
        depth: 0.75,
        fronts: [
            clapboard('The cream back', CREAM),
            clapboard('The blue back', POWDER_BLUE),
            clapboard('The salmon back', SALMON),
        ],
    },
    {
        // Towards Bengal Barbecue
        from: [-12.6, -27.1],
        to: [-12.15, -28.7],
        depth: 0.75,
        fronts: [clapboard('The salmon side', SALMON), clapboard('The cream side', CREAM)],
    },
];

// The thatched huts between the Tiki Room and the Tropical Hideaway.
const HUTS = [
    { x: -3.85, z: -27.25, turn: 0, scale: 0.9 },
    { x: -4.3, z: -26.42, turn: 0, scale: 0.68 },
] as const;
const JUICE_BAR = { x: -5.4, z: -30.25, turn: 0.1 } as const;
const TRUCK = { x: -11.02, z: -23.4, turn: Math.PI } as const;
const POWERHOUSE = { x: -11.8, z: -23.08, turn: 0 } as const;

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
    ...RIVER_BELLE,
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

const around = (at: Parameters<typeof placed>[0], wide: number, deep: number): Flat =>
    placed(at, [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ]);

// Where the new models stand, so that no guest or tree stands inside one.
export function adventurelandFootprints(): readonly Flat[] {
    return [
        ...SHOPS.map(rowFootprint),
        BOATHOUSE_FOOTPRINT,
        box(TIKI[0] - 0.76, TIKI[1] - 0.97, TIKI[0] + 0.76, TIKI[1] + 0.97),
        box(HIDEAWAY[0] - 0.8, HIDEAWAY[1] - 0.2, HIDEAWAY[0] + 0.8, HIDEAWAY[1] + 0.45),
        circle(...TEMPLE, 0.5),
        // The Treehouse
        circle(-14.2, -24.2, 0.75),
        ...HUTS.map((hut) => around(hut, 0.66 * hut.scale, 0.6 * hut.scale)),
        around(JUICE_BAR, 0.52, 0.44),
        around(POWERHOUSE, 0.3, 0.28),
        around(TRUCK, 0.26, 0.6),
    ];
}

const UMBRELLAS: readonly (readonly [x: number, z: number, colour: string])[] = [
    [-13.35, -30.4, '#edeadf'],
    [-13.44, -30.12, '#edeadf'],
    [-13.72, -29.93, '#edeadf'],
    [-13.88, -29.65, '#edeadf'],
    [-13.54, -29.69, '#edeadf'],
    [-13.95, -29.37, '#edeadf'],
    [-13.61, -29.37, '#edeadf'],
    [-13.31, -29.37, '#edeadf'],
    [-13.35, -29.07, '#edeadf'],
    [-13.65, -29.05, '#edeadf'],
    [-12.74, -30.22, '#edeadf'],
    [-12.55, -29.93, '#edeadf'],
    [-12.67, -29.63, '#edeadf'],
    [-12.97, -29.46, '#edeadf'],
    [-12.44, -29.69, '#edeadf'],
    [-14.39, -28.52, '#cfe6da'],
    [-14.1, -28.71, '#cfe6da'],
    [-13.84, -28.75, '#cfe6da'],
    [-13.82, -28.46, '#cfe6da'],
    [-14.12, -28.41, '#cfe6da'],
    [-15.42, -27.58, '#cfe6da'],
    [-15.12, -27.58, '#cfe6da'],
    [-15.52, -27.3, '#cfe6da'],
    [-15.23, -27.3, '#cfe6da'],
    [-14.93, -27.3, '#cfe6da'],
    [-15.57, -27.01, '#cfe6da'],
    [-15.31, -27, '#cfe6da'],
    [-15.03, -27.01, '#cfe6da'],
    [-15.42, -26.73, '#cfe6da'],
    [-15.12, -26.71, '#cfe6da'],
    [-15.23, -26.45, '#cfe6da'],
    [-14.97, -26.43, '#cfe6da'],
    [-15.14, -26.15, '#cfe6da'],
    [-12.75, -26.15, '#c99a45'],
    [-12.35, -26.25, '#c99a45'],
    [-6.1, -26.2, '#b9743c'],
    [-5.95, -26.55, '#b9743c'],
];

function addEntrance(pieces: Pieces): void {
    const group = (x: number, z: number, turn: number) => pieces.group(x, z, 1, { turn });
    models.entranceArch(group(-4.4, -30.14, Math.PI / 2));
    models.entranceBridge(group(-4.85, -30.1, 0));
    models.juiceBar(group(JUICE_BAR.x, JUICE_BAR.z, JUICE_BAR.turn));
    models.tikiRoom(group(...TIKI, Math.PI));
    models.hideaway(group(...HIDEAWAY, Math.PI));
    HUTS.forEach(({ x, z, scale, turn }) => models.hut(pieces.group(x, z, scale, { turn })));
    models.sail(group(-5.75, -25.95, 0.3), '#8d9a86');
    models.sail(group(-5.25, -26.2, 1.4), '#d8cba8');
}

function addBazaar(pieces: Pieces): void {
    models.bazaarGate(pieces.group(-8.6, -28.2, 1, { turn: 0.2 }));
}

function addOutpost(pieces: Pieces): void {
    models.temple(pieces.group(...TEMPLE, 1, { turn: 0.78 }));
    models.truck(pieces.group(TRUCK.x, TRUCK.z, 1, TRUCK));
    models.powerhouse(pieces.group(POWERHOUSE.x, POWERHOUSE.z));
    const turn = -Math.atan2(to[1] - from[1], to[0] - from[0]);
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
    models.queueBridge(pieces.group(...middle, 1, { turn }));
}

export function createAdventureland(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    SHOPS.forEach((row) => addRow(pieces, row));
    addAdventurelandRoofs(pieces);
    addEntrance(pieces);
    addBazaar(pieces);
    addJungleCruise(pieces);
    addRideHallRoofs(pieces);
    addOutpost(pieces);
    const put = pieces.group(0, 0);
    UMBRELLAS.forEach(([x, z, colour]) => addUmbrella(put, x, z, colour));
    return pieces.build(uniforms);
}
