import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, type Mesh } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import type { Uniforms } from './materials';
import { addCafeHall, CAFE_HALL } from './cafe-orleans';
import { carriageHouse, palace, veranda } from './new-orleans-models';
import { segments } from './outline';
import { createPieces, type Pieces, type Put } from './pieces';
import { addPirates, pirateFootprints } from './pirates';
import { depot, STATION_FOOTPRINTS, trackside } from './railroad-depot';
import { addRow, rowFootprint, type Front, type Row } from './storefronts';
import { addUmbrella } from './umbrellas';

const CREAM = '#efe6cf';
const BLACK = '#2e3234';
const SAGE = '#3f6f66';
const BLUE = '#7fa0b4';
const SHINGLE = '#8a6f62';
const SLATE = '#7b8087';
const TIN = '#c2b184';
const hip = (colour: string) => ({ kind: 'hip', colour }) as const;
const house = { trim: CREAM, pattern: WALL.lace } as const;

const YELLOW: Front = {
    name: 'The butter-yellow house',
    width: 0.8,
    storeys: 2.5,
    wall: '#e3d098',
    ...house,
    gallery: { iron: SAGE, roof: SAGE },
    awning: ['#6d4a52', '#e9dfc8'],
    dormers: 2,
    roof: hip(TIN),
};
const BRICK: Front = {
    name: 'The brick house',
    width: 0.7,
    storeys: 2.6,
    wall: '#a86a50',
    trim: CREAM,
    pattern: WALL.brick,
    crown: 'stepped',
    chimneys: '#8f5a48',
    gallery: { iron: BLACK },
};
const PINK: Front = {
    name: 'The pink house',
    width: 0.8,
    storeys: 2.5,
    wall: '#e0a99a',
    ...house,
    gallery: { iron: BLACK, roof: SLATE },
    dormers: 2,
    roof: hip(SHINGLE),
};

// Every street front of New Orleans Square, each row walked with its houses on the left.
export const HOUSES: readonly Row[] = [
    {
        // The side of Tiana's Palace on Orleans Street, across from the great fig tree
        from: [-22.35, -22.75],
        to: [-23.45, -23.95],
        depth: 0.6,
        fronts: [
            { ...BRICK, width: 0.6 },
            {
                name: 'The grey-blue house with a Dutch gable',
                width: 0.95,
                storeys: 2.7,
                wall: '#9ea7ac',
                trim: '#e6e4dc',
                pattern: WALL.arcade,
                crown: 'dutch',
                awning: ['#2f3f6b', '#2f3f6b'],
            },
        ],
    },
    {
        from: [-24.7, -22.55],
        to: [-23.9, -21.7],
        depth: 0.5,
        fronts: [{ ...YELLOW, name: 'The back of the palace', wall: '#d89a3a', awning: undefined }],
    },
    {
        from: [-23.15, -21.1],
        to: [-24, -21.3],
        depth: 0.5,
        fronts: [{ ...PINK, name: 'The lockers', dormers: 1 }],
    },
    {
        from: [-24.02, -21.3],
        to: [-24.5, -20.5],
        depth: 0.55,
        fronts: [{ ...BRICK, name: 'The house by the tracks' }],
    },
    {
        from: [-20.5, -23.72],
        to: [-21.9, -23.8],
        depth: 0.6,
        fronts: [
            YELLOW,
            {
                name: 'The sage house',
                width: 0.65,
                storeys: 2.3,
                wall: '#b7bfae',
                ...house,
                gallery: { iron: SAGE },
                awning: ['#5f7f58', '#eee8d6'],
                crown: 'pediment',
            },
        ],
    },
    {
        from: [-21.92, -23.8],
        to: [-22.12, -21.55],
        depth: 0.55,
        fronts: [
            { ...PINK, name: 'The corner of Orleans Street', roof: hip(SLATE) },
            { ...BRICK, storeys: 2.3 },
            {
                name: 'The courtyard house',
                width: 0.8,
                storeys: 2.4,
                wall: '#d9bc72',
                ...house,
                gallery: { iron: BLUE, roof: BLUE },
                dormers: 2,
                roof: hip(SHINGLE),
            },
        ],
    },
    {
        from: [-20.65, -22.15],
        to: [-19.98, -22.98],
        depth: 0.25,
        fronts: [
            {
                name: 'The Café Orleans on Royal Street',
                width: 1,
                storeys: 2,
                wall: '#e6d7ae',
                trim: '#8a9c82',
                pattern: WALL.lace,
                gallery: { iron: '#55688c', roof: '#55688c' },
            },
        ],
    },
    {
        from: [-21.65, -21.35],
        to: [-21.05, -22.25],
        depth: 0.4,
        fronts: [{ ...YELLOW, name: 'The court of angels', gallery: { iron: BLACK } }],
    },
    {
        // The other side of Royal Street
        from: [-18.62, -23.78],
        to: [-20.05, -22.12],
        depth: 0.55,
        fronts: [
            { ...YELLOW, name: 'The corner of Royal Street', gallery: { iron: '#55688c' } },
            {
                name: 'The red house',
                width: 0.7,
                storeys: 2.7,
                wall: '#9e3f36',
                ...house,
                gallery: { iron: BLACK, roof: SLATE },
                awning: ['#4f7f5c', '#eee8d6'],
                chimneys: '#7d4238',
            },
            { ...PINK, name: 'The last pink house' },
        ],
    },
    {
        from: [-19.95, -21.88],
        to: [-21.1, -21.2],
        depth: 0.5,
        fronts: [
            { ...BRICK, name: 'The brick shop' },
            { ...PINK, name: 'The cream house', wall: '#e8d08a', gallery: { iron: SAGE } },
        ],
    },
];

const VERANDA = [-18.5, -23.72] as const;
export const PALACE = { x: -24.13, z: -23.58, turn: Math.atan2(-0.55, -0.83) } as const;
const FIG = [-22.55, -24.35] as const;

const box = (x0: number, z0: number, x1: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];

// Where the new houses stand, so that no guest or tree stands inside one.
export function newOrleansFootprints(): readonly Flat[] {
    const [x, z] = VERANDA;
    return [
        ...HOUSES.map(rowFootprint),
        box(x - 0.4, z - 0.4, x + 0.4, z + 0.4),
        CAFE_HALL.flat(),
        // Tiana's Palace and Madame Leota's carriage house
        [-23.5, -24, -24.75, -23.17, -24.25, -22.4, -23, -23.25],
        [-29.1, -32.3, -29.8, -31.9, -29.1, -30.95, -28.5, -31.4],
        ...STATION_FOOTPRINTS,
        ...pirateFootprints(),
    ];
}

function addFig(put: Put): void {
    put(new CylinderGeometry(0.07, 0.13, 0.7, 7), '#7a6a58', [0, 0.35, 0]);
    for (const [x, y, z, size] of [
        [0, 1.12, 0, 0.6],
        [0.34, 0.95, 0.12, 0.42],
        [-0.3, 0.98, 0.22, 0.42],
        [-0.1, 0.92, -0.36, 0.42],
        [0.22, 1.3, -0.12, 0.38],
    ] as const) {
        const green = size > 0.5 ? '#34542a' : '#3d6131';
        put(new IcosahedronGeometry(size, 1), green, [x, y, z]);
    }
}

function addTables(put: Put): void {
    for (const [x, z, colour] of [
        // The Cafe Orleans, the French Market and the Mint Julep Bar
        [-20.3, -24.1, '#8f9fc4'],
        [-20.55, -24.25, '#8f9fc4'],
        [-20.8, -24.1, '#8f9fc4'],
        [-21.05, -24.22, '#8f9fc4'],
        [-18.95, -24.35, '#4f86b8'],
        [-18.7, -24.55, '#4f86b8'],
        [-18.55, -24.25, '#4f86b8'],
        [-18.3, -24.45, '#4f86b8'],
        [-23.05, -24.05, '#5f82b8'],
        [-22.75, -23.75, '#eef0f2'],
        [-22.98, -24.35, '#eef0f2'],
    ] as const) {
        addUmbrella(put, x, z, colour);
    }
}

// The iron rail and lamps along the edge of the river.
function addRiverRail(put: Put): void {
    const shore = [-22.2, -27.52, -21, -27.22, -19.8, -27.22, -18.8, -27.42, -17.6, -27.88];
    for (const [from, to] of segments(shore)) {
        const [dx, dz] = [to.x - from.x, to.y - from.y];
        const turned = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = -Math.atan2(dz, dx);
        };
        const [x, z] = [(from.x + to.x) / 2, (from.y + to.y) / 2];
        const long = Math.hypot(dx, dz);
        put(new BoxGeometry(long, 0.014, 0.016), '#23282a', [x, 0.12, z], turned);
        put(new BoxGeometry(long, 0.012, 0.014), '#23282a', [x, 0.05, z], turned);
        put(new CylinderGeometry(0.012, 0.02, 0.36, 5), '#23282a', [from.x, 0.18, from.y]);
        put(new ConeGeometry(0.035, 0.07, 6).rotateX(Math.PI), '#f6efd8', [from.x, 0.4, from.y]);
    }
}

function addModels(pieces: Pieces): void {
    const group = (x: number, z: number, turn = 0) => pieces.group(x, z, 1, { turn });
    palace(group(PALACE.x, PALACE.z, PALACE.turn));
    veranda(group(...VERANDA));
    addCafeHall(pieces);
    carriageHouse(group(-29.2, -31.68, 2.1));
    depot(trackside(pieces));
    addFig(group(...FIG));
}

export function createNewOrleans(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    HOUSES.forEach((row) => addRow(pieces, row));
    const put = pieces.group(0, 0);
    addModels(pieces);
    addPirates(pieces);
    addTables(put);
    addRiverRail(put);
    return pieces.build(uniforms);
}
