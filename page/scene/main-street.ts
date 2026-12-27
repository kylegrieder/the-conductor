import { BoxGeometry, ConeGeometry, CylinderGeometry, type Mesh } from 'three';

import { WALL } from './architecture';
import type { Uniforms } from './materials';
import { createPieces, type Pieces, type Put } from './pieces';
import { addRow, SHOP_DEPTH, slopes, wedge, type Front, type Row } from './storefronts';
import { addStreetRails } from './street-rails';

const CREAM = '#efe2c4';
const WHITE = '#faf7ef';
const { brick } = WALL;

// Every front below was matched to photographs of the real one, colour by colour.
const emporium = {
    storeys: 2,
    wall: '#efcf95',
    trim: '#f0dcc0',
    roof: { kind: 'mansard', colour: '#93aebb' },
    awning: ['#a82e3f', '#a82e3f'],
    cresting: '#3e8f8a',
} as const;
const showcase = {
    storeys: 3,
    wall: '#a3c4b8',
    trim: '#efe6cc',
    roof: { kind: 'mansard', colour: '#333b47' },
    awning: ['#2f6b57', '#f3f0e4'],
} as const;
const fortuosity = { storeys: 2, wall: '#e3c08f', trim: CREAM, pattern: brick } as const;
const carnation = {
    storeys: 2,
    wall: '#94523f',
    trim: '#ead9b0',
    pattern: brick,
    roof: { kind: 'mansard', colour: '#3b3735' },
    cresting: '#4f8f8a',
} as const;
const market = {
    storeys: 2,
    wall: '#7e5550',
    trim: '#e6d3a8',
    pattern: brick,
    roof: { kind: 'mansard', colour: '#7a4a48' },
    cresting: WHITE,
} as const;
const refreshment = {
    storeys: 2,
    wall: '#a6565a',
    trim: '#e9ddc6',
    pattern: brick,
    roof: { kind: 'mansard', colour: '#4f7480' },
    cresting: '#2c3f52',
} as const;
const photo = { storeys: 2, wall: '#b9cdd2', trim: '#dcc5a0' } as const;
const clothiers = { storeys: 2, wall: '#aeb8c4', trim: WHITE } as const;
const plaza = {
    storeys: 1.6,
    wall: '#f0dccb',
    trim: WHITE,
    roof: { kind: 'mansard', colour: '#6a5550' },
    cresting: WHITE,
} as const;
const bank = {
    storeys: 2,
    wall: '#b07a70',
    trim: '#a9a3b5',
    pattern: brick,
    awning: ['#3d479a', '#3d479a'],
} as const;
const opera = { storeys: 1.8, wall: '#e8dbb0', trim: WHITE } as const;
const jolly = {
    storeys: 1.4,
    wall: '#e9ddb5',
    trim: WHITE,
    roof: { kind: 'hip', colour: '#5f5c66' },
} as const;

const row = (
    from: Row['from'],
    to: Row['to'],
    fronts: readonly Front[],
    depth = SHOP_DEPTH,
): Row => ({
    from,
    to,
    depth,
    fronts,
});
const onRight = (...args: Parameters<typeof row>): Row => ({ ...row(...args), side: 'right' });

const TOWN_SQUARE_WEST: readonly Row[] = [
    row(
        [-3.56, -10.7],
        [-3.56, -11.9],
        [{ name: 'Guided Tours', width: 1, storeys: 1.6, wall: '#a8706a', trim: '#e3c98a' }],
    ),
    row(
        [-3.24, -11.9],
        [-3.24, -13.4],
        [
            {
                name: 'City Hall',
                width: 1,
                storeys: 2,
                wall: '#9b6a66',
                trim: '#e3c98a',
                pattern: brick,
                roof: { kind: 'mansard', colour: '#7d665c' },
                balcony: true,
                cresting: '#3a3634',
                turret: { at: 'middle', top: 'mansard', colour: '#7d665c' },
            },
        ],
    ),
    row(
        [-3.66, -13.4],
        [-3.66, -14.6],
        [
            {
                name: 'Town Square arcade',
                width: 1,
                storeys: 1.7,
                wall: '#a0716a',
                trim: '#efdc9f',
                pattern: brick,
                balcony: true,
            },
        ],
    ),
    row(
        [-3.36, -14.6],
        [-3.36, -15.33],
        [
            {
                name: 'Fire Department',
                width: 1,
                storeys: 2.1,
                wall: '#a8696a',
                trim: '#f6e3a6',
                pattern: brick,
                crown: 'stepped',
                awning: ['#8e2a36', '#8e2a36'],
            },
        ],
    ),
];

const EMPORIUM_BLOCK: readonly Row[] = [
    row(
        [-4.3, -15.86],
        [-2.5, -15.86],
        [
            {
                name: 'Emporium, west bay',
                width: 5,
                storeys: 2,
                wall: '#b79a98',
                trim: WHITE,
                pattern: brick,
                roof: { kind: 'mansard', colour: '#8b9297' },
            },
            {
                name: 'Emporium, fan front',
                width: 7,
                storeys: 2,
                wall: '#c9a28e',
                trim: CREAM,
                pattern: brick,
                crown: 'arch',
                awning: ['#4b7a5e', '#f3f0e4'],
            },
            {
                name: 'Carriage Place',
                width: 8,
                storeys: 2,
                wall: '#efe8d6',
                trim: '#6fa6cf',
                roof: { kind: 'mansard', colour: '#66595a' },
                awning: ['#b23a44', '#b23a44'],
                turret: { at: 'end', top: 'cone', colour: '#66595a' },
            },
        ],
    ),
    row(
        [-2.5, -15.72],
        [-1, -15.66],
        [
            {
                name: 'Emporium Annex',
                width: 5,
                storeys: 2,
                wall: '#c9d3be',
                trim: CREAM,
                crown: 'pediment',
            },
            { name: 'Emporium on the square', width: 10, ...emporium },
        ],
    ),
    row(
        [-1, -15.66],
        [-0.32, -16.35],
        [
            {
                name: 'Emporium',
                width: 1,
                ...emporium,
                turret: { at: 'middle', top: 'mansard', colour: '#93aebb' },
            },
        ],
    ),
    row(
        [-0.32, -16.35],
        [-0.32, -17.7],
        [{ name: 'Emporium on the street', width: 1, ...emporium }],
    ),
    row(
        [-0.28, -17.7],
        [-0.28, -19.05],
        [
            {
                name: 'Novelties',
                width: 6,
                storeys: 2,
                wall: '#cfdccb',
                trim: '#f0dfc8',
                crown: 'stepped',
                bays: 1,
                awning: ['#efe6d2', '#b9a88c'],
            },
            {
                name: 'Crystal Arcade',
                width: 9,
                storeys: 2,
                wall: '#6fa3a6',
                trim: '#a63a48',
                roof: { kind: 'gable', colour: '#55898c' },
                crown: 'arch',
            },
        ],
    ),
    row(
        [-0.34, -19.05],
        [-0.34, -20.55],
        [
            {
                name: 'New Century Jewelry',
                width: 7,
                storeys: 3,
                wall: '#c4857a',
                trim: WHITE,
                pattern: brick,
                crown: 'arch',
                awning: ['#2f3f6b', '#2f3f6b'],
            },
            {
                name: 'Fortuosity Shop',
                width: 9,
                ...fortuosity,
                crown: 'arch',
                bays: 1,
                awning: [CREAM, '#d9c7a0'],
            },
        ],
    ),
    row(
        [-0.38, -20.62],
        [-1.6, -20.44],
        [{ name: 'Fortuosity, side street', width: 1, ...fortuosity }],
    ),
];

const CARNATION_BLOCK: readonly Row[] = [
    row(
        [-2.4, -21.18],
        [-0.36, -21.55],
        [
            {
                name: 'Carnation Café terrace',
                width: 1,
                ...carnation,
                awning: ['#c23a36', '#f6f1e4'],
            },
        ],
    ),
    row(
        [-0.32, -21.55],
        [-0.32, -22.4],
        [
            {
                name: 'Carnation Café',
                width: 1,
                ...carnation,
                turret: { at: 'start', top: 'mansard', colour: '#3b3735' },
            },
        ],
    ),
    row(
        [-0.34, -22.4],
        [-0.34, -23.5],
        [
            {
                name: 'Cream gable',
                width: 3.5,
                storeys: 1.8,
                wall: '#ebddb4',
                trim: CREAM,
                roof: { kind: 'gable', colour: '#a08d74' },
                awning: ['#5f86b0', WHITE],
            },
            {
                name: 'Gibson Girl, tall front',
                width: 4,
                storeys: 2.8,
                wall: '#9e6357',
                trim: '#cfc6b8',
                pattern: brick,
            },
            {
                name: 'Gibson Girl Ice Cream Parlor',
                width: 6,
                storeys: 1.8,
                wall: '#ddb9b4',
                trim: '#b9ccd3',
                pattern: brick,
                crown: 'arch',
                awning: ['#5f86b0', WHITE],
            },
        ],
    ),
    row(
        [-0.32, -23.5],
        [-0.32, -24.3],
        [
            {
                name: 'Penny Arcade',
                width: 1,
                storeys: 1.9,
                wall: '#8e1f3c',
                trim: '#e8d9b4',
                roof: { kind: 'gable', colour: '#a85a58' },
            },
        ],
    ),
    row(
        [-0.34, -24.3],
        [-0.34, -25.2],
        [
            { name: 'Low link', width: 1.5, storeys: 1.5, wall: '#8c5550', trim: CREAM },
            {
                name: 'Candy Palace',
                width: 7,
                storeys: 1.9,
                wall: '#8f5752',
                trim: '#f1dedb',
                pattern: brick,
                crown: 'arch',
                awning: ['#a58aa6', WHITE],
            },
        ],
    ),
    row(
        [-0.34, -25.2],
        [-0.34, -26.06],
        [
            {
                name: 'Teal front',
                width: 3.5,
                storeys: 1.8,
                wall: '#83b7bc',
                trim: '#e3c4be',
                crown: 'pediment',
                awning: ['#17403f', '#17403f'],
            },
            { name: 'Refreshment Corner', width: 6, ...refreshment },
        ],
    ),
    row(
        [-0.38, -26.08],
        [-2.4, -25.74],
        [
            {
                name: 'Refreshment Corner patio',
                width: 3,
                ...refreshment,
                awning: ['#c5282f', WHITE],
            },
            { name: 'Patio, grey front', width: 2, storeys: 2, wall: '#a9adb0', trim: WHITE },
        ],
    ),
];

const CINEMA_BLOCK: readonly Row[] = [
    onRight(
        [3.36, -15.66],
        [2.5, -15.55],
        [
            { name: 'Pink annex', width: 4, storeys: 1.8, wall: '#e6cdbb', trim: WHITE },
            {
                name: 'Hills Bros. front',
                width: 6,
                storeys: 2,
                wall: '#ddb765',
                trim: CREAM,
                crown: 'pediment',
                balcony: true,
            },
        ],
    ),
    onRight(
        [2.5, -15.55],
        [1.74, -15.72],
        [{ name: 'Disney Showcase', width: 1, ...showcase, bays: 1 }],
    ),
    onRight(
        [1.74, -15.72],
        [1.15, -16.28],
        // No awning on the corner, where the omnibus turns in from the square
        [{ name: 'Disney Showcase, corner', width: 1, ...showcase, bays: 1, awning: undefined }],
    ),
    onRight(
        [1.15, -16.28],
        [1.15, -17.3],
        [
            { name: 'Disney Showcase, street', width: 4, ...showcase },
            { name: 'Magic Shop', width: 6, ...showcase, awning: ['#3f6da8', WHITE] },
        ],
    ),
    onRight(
        [1.15, -17.3],
        [1.15, -20.1],
        [
            {
                name: 'New Sounds',
                width: 4,
                storeys: 1.8,
                wall: '#e9c39a',
                trim: CREAM,
                crown: 'arch',
            },
            {
                name: '20th Century Music',
                width: 3.5,
                storeys: 1.6,
                wall: '#6795be',
                trim: WHITE,
                roof: { kind: 'gable', colour: '#4a4d55' },
                awning: ['#3f6da8', WHITE],
            },
            {
                name: 'Main Street Cinema',
                width: 8,
                storeys: 2,
                wall: '#8a5552',
                trim: '#e9dcc0',
                pattern: brick,
                crown: 'arch',
            },
            {
                name: 'Pink gable',
                width: 4.5,
                storeys: 1.7,
                wall: '#dda095',
                trim: '#f2d6cb',
                roof: { kind: 'gable', colour: '#a9776d' },
                awning: ['#4a4040', CREAM],
            },
            {
                name: 'Disneyana',
                width: 5,
                storeys: 2.8,
                wall: '#8c8488',
                trim: '#eef2ec',
                pattern: brick,
                crown: 'arch',
                awning: ['#1f7f8c', '#1f7f8c'],
            },
            {
                name: 'Canned Goods',
                width: 5,
                storeys: 1.8,
                wall: '#a9bfc4',
                trim: '#efe3b8',
                crown: 'pediment',
                awning: [CREAM, CREAM],
            },
            { name: 'Market House', width: 11, ...market },
        ],
    ),
    onRight(
        [1.2, -20.24],
        [3.08, -20.63],
        [
            {
                name: 'Market House, side street',
                width: 11,
                ...market,
                turret: { at: 'start', top: 'mansard', colour: '#7a4a48' },
            },
            {
                name: 'Hotel Marceline',
                width: 8,
                storeys: 2,
                wall: '#b9c2b2',
                trim: WHITE,
                crown: 'pediment',
            },
        ],
    ),
];

const CLOTHIERS_BLOCK: readonly Row[] = [
    onRight(
        [3, -21.42],
        [1.3, -21],
        [
            {
                name: 'Painless Dentist',
                width: 5,
                storeys: 2,
                wall: '#e6c8bf',
                trim: CREAM,
                crown: 'pediment',
            },
            {
                name: 'Side street brick',
                width: 7,
                storeys: 2,
                wall: '#a55a4c',
                trim: CREAM,
                pattern: brick,
                turret: { at: 'start', top: 'dome', colour: '#4a6468' },
            },
            {
                name: 'Clothiers, side street',
                width: 6,
                ...clothiers,
                wall: '#8ea9c4',
                balcony: true,
            },
        ],
    ),
    onRight(
        [1.06, -21.1],
        [1.06, -25.85],
        [
            {
                name: 'Disney Clothiers',
                width: 9,
                ...clothiers,
                awning: ['#7e2233', '#7e2233'],
                turret: { at: 'start', top: 'cone', colour: '#a8938f' },
            },
            {
                name: 'Tall red brick',
                width: 6,
                storeys: 2.8,
                wall: '#a9564b',
                trim: '#e4eaea',
                pattern: brick,
                awning: ['#3f8a6a', WHITE],
            },
            {
                name: 'Tan front',
                width: 4,
                storeys: 1.8,
                wall: '#e2b777',
                trim: CREAM,
                crown: 'arch',
            },
            {
                name: 'Chester Drawers',
                width: 5,
                storeys: 1.9,
                wall: '#afb9ac',
                trim: WHITE,
                crown: 'arch',
                cresting: '#2f3330',
            },
            {
                name: 'Castle Bros.',
                width: 9,
                storeys: 2.3,
                wall: '#b0705f',
                trim: CREAM,
                pattern: brick,
                crown: 'pediment',
                balcony: true,
                awning: ['#7a5a48', CREAM],
            },
            {
                name: 'Crystal Arts',
                width: 4,
                storeys: 1.5,
                wall: '#b9a79a',
                trim: WHITE,
                roof: { kind: 'gable', colour: '#8d827c' },
            },
            {
                name: 'Silhouette Studio',
                width: 4,
                storeys: 2.5,
                wall: '#a79faa',
                trim: '#5f9a98',
                roof: { kind: 'mansard', colour: '#3c5a5a' },
                awning: ['#3f6da8', '#d9c39a'],
            },
            {
                name: 'Porch house',
                width: 6,
                storeys: 1.8,
                wall: '#6c8ca8',
                trim: WHITE,
                roof: { kind: 'gable', colour: '#4f565e' },
                balcony: true,
            },
            {
                name: 'China Closet',
                width: 7,
                storeys: 2,
                wall: '#ead9ca',
                trim: WHITE,
                roof: { kind: 'mansard', colour: '#6e6055' },
                crown: 'pediment',
                awning: ['#d99aa4', '#d99aa4'],
            },
            {
                name: 'Main Street Photo Supply',
                width: 8,
                ...photo,
                crown: 'pediment',
                awning: ['#5f86b0', WHITE],
            },
        ],
    ),
    onRight(
        [1.2, -26.08],
        [3.3, -25.44],
        [
            { name: 'Photo Supply on the hub', width: 9, ...photo, crown: 'arch' },
            {
                name: 'Coral front',
                width: 3.5,
                storeys: 1.9,
                wall: '#d89a85',
                trim: CREAM,
                crown: 'arch',
            },
            { name: 'Teal narrow front', width: 3.5, storeys: 1.8, wall: '#4f8d94', trim: CREAM },
            {
                name: 'Baby Care',
                width: 6,
                storeys: 1.9,
                wall: '#d3b48e',
                trim: CREAM,
                pattern: brick,
                awning: ['#8e2a36', '#8e2a36'],
            },
        ],
    ),
];

const TOWN_SQUARE_EAST: readonly Row[] = [
    onRight([5.3, -10.36], [4.16, -10.36], [{ name: 'Bank, station side', width: 1, ...bank }]),
    onRight(
        [4.16, -10.4],
        [4.16, -12.4],
        [
            { name: 'Bank of Main Street', width: 15, ...bank, crown: 'arch' },
            {
                name: 'Opera House, south wing',
                width: 6,
                ...opera,
                awning: ['#7e2233', '#7e2233'],
            },
        ],
    ),
    onRight(
        [3.78, -12.4],
        [3.78, -13.9],
        [
            {
                name: 'Main Street Opera House',
                width: 1,
                ...opera,
                storeys: 2.6,
                crown: 'pediment',
                balcony: true,
            },
        ],
        0.5,
    ),
    onRight(
        [4.14, -13.9],
        [4.14, -15.36],
        [
            {
                name: 'Opera House, north wing',
                width: 5,
                ...opera,
                awning: ['#7e2233', '#7e2233'],
            },
            {
                name: 'Brick front',
                width: 4,
                storeys: 1.9,
                wall: '#9c6a66',
                trim: '#b9b4ac',
                pattern: brick,
            },
            {
                name: 'Mad Hatter',
                width: 6,
                storeys: 1.9,
                wall: '#9c6a66',
                trim: '#b9b4ac',
                pattern: brick,
                crown: 'stepped',
                awning: ['#5f8a8c', WHITE],
            },
        ],
    ),
];

const HUB: readonly Row[] = [
    onRight([7.3, -24.76], [3.86, -26.34], [{ name: 'Plaza Inn, south', width: 1, ...plaza }]),
    onRight([3.86, -26.36], [3.36, -27.62], [{ name: 'Plaza Inn, west', width: 1, ...plaza }]),
    onRight([3.36, -27.64], [4.44, -28.14], [{ name: 'Plaza Inn, porch', width: 1, ...plaza }]),
    onRight(
        [4.36, -28.16],
        [5.04, -29.2],
        [
            {
                name: 'Plaza Inn',
                width: 1,
                ...plaza,
                turret: { at: 'middle', top: 'mansard', colour: '#6a5550' },
            },
        ],
    ),
    onRight([5.06, -29.2], [5.06, -30.54], [{ name: 'Plaza Inn, north', width: 1, ...plaza }]),
    onRight(
        [3.96, -19.1],
        [3.96, -20.8],
        [
            {
                name: 'Main Street Lockers',
                width: 1,
                storeys: 1.6,
                wall: '#b7b5b0',
                trim: WHITE,
                roof: { kind: 'hip', colour: '#4f6468' },
            },
        ],
    ),
];

export const MAIN_STREET: readonly Row[] = [
    ...TOWN_SQUARE_WEST,
    ...EMPORIUM_BLOCK,
    ...CARNATION_BLOCK,
    ...CINEMA_BLOCK,
    ...CLOTHIERS_BLOCK,
    ...TOWN_SQUARE_EAST,
    ...HUB,
];

function addMarquee(put: Put): void {
    put(new BoxGeometry(0.5, 0.12, 0.26), '#f2c230', [0, 0.46, 0.13]);
    put(new BoxGeometry(0.52, 0.03, 0.28), '#2b2622', [0, 0.4, 0.13]);
    put(new CylinderGeometry(0.12, 0.12, 0.03, 12).rotateX(Math.PI / 2), CREAM, [0, 0.55, 0.24]);
}

// The striped-umbrella terrace in West Center Street has a copper-roofed bandstand at its mouth.
function addGazebo(put: Put): void {
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const at = [Math.cos(angle) * 0.2, 0.17, Math.sin(angle) * 0.2] as const;
        put(new CylinderGeometry(0.014, 0.014, 0.34, 5), i % 2 ? '#c23a36' : CREAM, at);
    }
    put(new ConeGeometry(0.28, 0.2, 8), '#c98468', [0, 0.44, 0]);
    put(new ConeGeometry(0.08, 0.2, 8), '#c98468', [0, 0.58, 0]);
}

function addJollyHoliday(put: Put): void {
    const { roof, trim, wall } = jolly;
    put(new BoxGeometry(1.7, 0.62, 1.9), wall, [0, 0.31, 0], undefined, WALL.victorian);
    put(new BoxGeometry(1.86, 0.05, 2.06), trim, [0, 0.63, 0]);
    put(slopes(1.96, 0.62, 2.16, 0.3), roof.colour, [0, 0.96, 0]);
    put(new BoxGeometry(0.62, 0.05, 0.68), trim, [0, 1.29, 0]);
    for (const x of [-0.24, 0, 0.24]) {
        put(new ConeGeometry(0.02, 0.24, 5), trim, [x, 1.42, 0]);
    }
    put(wedge(0.62, 0.56, 0.5), trim, [0, 0.66, 0.86]);
}

function addFlagpole(put: Put): void {
    put(new CylinderGeometry(0.012, 0.02, 2.1, 6), '#f4f2ea', [0, 1.05, 0]);
    put(new BoxGeometry(0.34, 0.2, 0.01), '#b23a3f', [0.18, 1.96, 0]);
    put(new BoxGeometry(0.14, 0.11, 0.014), '#2f4377', [0.08, 2, 0]);
}

// Parasols over the café tables: where they stand, how many, and their two colours.
const TERRACES = [
    { x: -1.7, z: -26.5, across: 4, down: 2, colours: ['#c5282f', WHITE] },
    { x: -1.5, z: -21, across: 3, down: 1, colours: ['#c5282f', WHITE] },
    { x: -1.6, z: -27.9, across: 2, down: 3, colours: ['#f0c43c', WHITE] },
    { x: 3.4, z: -28.9, across: 3, down: 3, colours: ['#e89aa8', WHITE] },
] as const;

function addParasols(put: Put, { across, down, colours }: (typeof TERRACES)[number]): void {
    for (let i = 0; i < across * down; i++) {
        const [x, z] = [(i % across) * 0.34, Math.floor(i / across) * 0.34];
        const colour = colours[(i + Math.floor(i / across)) % 2] ?? WHITE;
        put(new CylinderGeometry(0.008, 0.008, 0.26, 4), CREAM, [x, 0.13, z]);
        put(new ConeGeometry(0.14, 0.08, 8), colour, [x, 0.29, z]);
    }
}

// Fences across the ways backstage, painted the green that is meant to go unnoticed.
const GATES: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = [
    [4.4, -16.5, 4.4, -15.3],
    [3.6, -18.8, 4.1, -18.8],
    [3.2, -24.1, 4, -24.1],
    [5.55, -24.8, 5.5, -25.7],
];

function addGate(pieces: Pieces, [x0, z0, x1, z1]: (typeof GATES)[number]): void {
    const width = Math.hypot(x1 - x0, z1 - z0);
    const turn = Math.atan2(z0 - z1, x1 - x0);
    const put = pieces.group((x0 + x1) / 2, (z0 + z1) / 2, 1, { turn });
    put(new BoxGeometry(width, 0.38, 0.05), '#6d8068', [0, 0.19, 0]);
    put(new BoxGeometry(width, 0.03, 0.08), '#55654f', [0, 0.39, 0]);
}

export function createMainStreet(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true });
    MAIN_STREET.forEach((shops) => addRow(pieces, shops));
    addMarquee(pieces.group(1.15, -18.09, 1, { turn: -Math.PI / 2 }));
    addGazebo(pieces.group(-0.75, -21.06));
    addJollyHoliday(pieces.group(-3.35, -27.4, 1, { turn: Math.PI / 2 }));
    addFlagpole(pieces.group(0.35, -13.6));
    addStreetRails(pieces.group(0, 0));
    GATES.forEach((gate) => addGate(pieces, gate));
    TERRACES.forEach((terrace) => addParasols(pieces.group(terrace.x, terrace.z), terrace));
    return pieces.build(uniforms);
}
