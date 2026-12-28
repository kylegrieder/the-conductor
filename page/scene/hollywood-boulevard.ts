import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { addShops, CREAM, shopsFootprint, shopsOverhang, TILE, type ShopRow } from './buena-fronts';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { addHollywoodSigns, signFootprints, signRoofs } from './hollywood-signs';
import type { Pieces, Put } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';
import { slopes } from './shapes';

const TEAL = '#5f9a92';
const ANIMATION_ROOF = 1.32;

// The fronts along both pavements of the boulevard, and round the corner towards the campus.
const ROWS: readonly ShopRow[] = [
    // The north side: a plain front and the red diner, past the tall Deco block
    {
        from: [6.48, 15.24],
        to: [8.56, 15.24],
        depth: 1.1,
        shops: [
            { width: 1.1, high: 0.62, wall: '#d6b994', trim: CREAM, awning: ['#3f6f68', CREAM] },
            {
                width: 0.98,
                high: 0.58,
                wall: CREAM,
                trim: '#b8332e',
                board: '#b8332e',
                parapet: 'stepped',
                ribs: { count: 5, colour: '#b8332e' },
                awning: ['#b8332e', '#b8332e'],
            },
        ],
    },
    // Past the arch, under red tiles
    {
        from: [12.56, 15.14],
        to: [16.2, 15.14],
        depth: 0.62,
        shops: [
            {
                width: 1,
                high: 0.62,
                wall: '#e6d3a4',
                trim: '#7a4a38',
                awning: ['#3f7f6c', CREAM],
                tiled: true,
            },
            { width: 1.1, high: 0.74, wall: '#d9a878', trim: CREAM, balcony: true, tiled: true },
            {
                width: 1,
                high: 0.6,
                wall: '#efe2c4',
                trim: '#5c7f86',
                awning: ['#a8443a', CREAM],
                tiled: true,
            },
        ],
    },
    // The animation building: its fronts on both sides of the way in
    {
        from: [16.6, 17.08],
        to: [13.72, 17.08],
        depth: 0.5,
        shops: [
            {
                width: 1,
                high: 1.2,
                wall: '#ebddb8',
                trim: '#c9b48c',
                pattern: WALL.deco,
                parapet: 'stepped',
                ribs: { count: 5, colour: TEAL },
            },
            {
                width: 1,
                high: 1.12,
                wall: '#e3d0a4',
                trim: TEAL,
                pattern: WALL.deco,
                ribs: { count: 7, colour: CREAM },
            },
            {
                width: 1,
                high: 1.2,
                wall: '#ebddb8',
                trim: '#c9b48c',
                pattern: WALL.deco,
                parapet: 'stepped',
                ribs: { count: 5, colour: TEAL },
            },
        ],
    },
    {
        from: [11.4, 17.2],
        to: [9.86, 17.2],
        depth: 0.5,
        shops: [
            {
                width: 1,
                high: 1.08,
                wall: '#e8c9a0',
                trim: '#a8604c',
                pattern: WALL.deco,
                parapet: 'curved',
                ribs: { count: 4, colour: CREAM },
            },
        ],
    },
];

const BLOCKS: readonly Block[] = [
    // The cinema behind the northern fronts, with its taller auditorium
    {
        outline: rectangle([4.9, 9.56], [10.42, 14.16]),
        high: 0.85,
        wall: '#d8c4a0',
        roof: '#bdb6a8',
        rim: CREAM,
    },
    {
        outline: rectangle([6.56, 9.56], [10.42, 13.58]),
        from: 0.885,
        high: 1.5,
        wall: '#d8c4a0',
        roof: '#eceeec',
        rim: '#c9a184',
    },
    // The ribbed corner beside the arch
    {
        outline: [
            [8.6, 14.2],
            [10.3, 14.2],
            [10.1, 14.75],
            [9.6, 15.1],
            [8.6, 15.2],
        ],
        high: 0.6,
        wall: '#cbbfa9',
        roof: '#b9b3a6',
    },
    // The halls of the animation building
    {
        outline: rectangle([9.4, 16.68], [17.55, 21.78]),
        high: ANIMATION_ROOF,
        wall: '#e6d6b0',
        roof: '#e6e7e3',
        windows: WALL.deco,
        rim: '#c9b48c',
    },
    // The theatre with the rounded front
    {
        outline: [
            [3.92, 19.35],
            [4.6, 17.66],
            [7.24, 17.66],
            [7.24, 19.22],
            [7.73, 19.23],
            [7.74, 20.4],
            [8.28, 20.47],
            [8.28, 20.98],
            [5.36, 20.98],
        ],
        high: 0.62,
        wall: '#ede3c4',
        roof: '#b3ada0',
        rim: CREAM,
    },
    {
        outline: rectangle([4.72, 7.24], [17.66, 19.2]),
        from: 0.655,
        high: 1.1,
        wall: '#ede3c4',
        roof: '#eceeec',
        rim: CREAM,
    },
    {
        outline: rectangle([7.3, 9.08], [18.6, 20.38]),
        high: 0.42,
        wall: '#e0cda4',
        roof: '#cfc8b8',
    },
];

// The tower on the corner by the arch, wider at its foot and under a green roof.
const CORNER = { x: 12.28, z: 14.88, half: 0.26 } as const;

function addCorner(put: Put): void {
    const { x, z, half } = CORNER;
    put(slopes(half * 2, 0.8, half * 2, 0.86), '#f0e4bf', [x, 0.4, z]);
    addBox(put, CREAM, [x - 0.25, x + 0.25], [0.78, 0.83], [z - 0.25, z + 0.25]);
    addBox(put, '#f0e4bf', [x - 0.21, x + 0.21], [0.8, 0.95], [z - 0.21, z + 0.21]);
    put(slopes(0.5, 0.14, 0.5, 0.1), '#4f8a72', [x, 1.02, z]);
    addBox(put, '#a8332c', [x - 0.13, x + 0.13], [0, 0.32], [z + 0.2, z + half + 0.012]);
    addBox(put, '#39474a', [x - 0.07, x + 0.07], [0.5, 0.66], [z + 0.2, z + 0.245]);
    addBox(put, '#39474a', [x - 0.25, x - 0.2], [0.5, 0.66], [z - 0.07, z + 0.07]);
}

// Upright slabs that step round the corner before the arch.
function addRibs(put: Put): void {
    for (let i = 0; i < 9; i++) {
        const share = i / 8;
        const [x, z] = [8.7 + share * 1.5, 15.2 - share ** 3 * 0.75];
        addBox(
            put,
            i % 2 ? '#b9ad98' : '#d3c8b4',
            [x - 0.03, x + 0.03],
            [0, 0.78 - share * 0.1],
            [z - 0.16, z + 0.03],
        );
    }
}

// Ducts and air units on the flat roofs, as they lie in the aerial photograph and the height survey.
const MACHINES: readonly RoofPlan[] = [
    {
        high: ANIMATION_ROOF,
        units: {
            patch: [
                [11.45, 19.65, 1.2, 0.42, 0.14],
                [12.2, 21.28, 2.2, 0.36, 0.14],
                [13.6, 20.45, 1.5, 0.36, 0.14],
                [15.4, 19.65, 1.4, 0.26, 0.12],
                [15.2, 20.72, 1.6, 0.34, 0.13],
            ],
            tan: [
                [10.72, 19.2, 0.12, 1.4, 0.15],
                [12.32, 19, 0.12, 1.2, 0.15],
                [14.42, 18.95, 0.12, 1, 0.15],
                [16.3, 18.85, 0.12, 1, 0.15],
                [13.05, 21, 0.12, 0.7, 0.15],
                [9.8, 21, 0.12, 1, 0.15],
            ],
            plant: [
                [11.55, 18.5, 1.1, 0.13, 0.08],
                [15, 18.5, 0.9, 0.13, 0.08],
                [14.6, 21.42, 1.5, 0.14, 0.09],
            ],
        },
    },
    {
        high: 0.85,
        units: {
            patch: [
                [5.45, 11, 0.8, 0.24, 0.08],
                [5.3, 13.2, 0.26, 0.5, 0.05],
            ],
        },
    },
    {
        high: 0.62,
        units: {
            white: [
                [5.6, 19.8, 0.6, 0.3, 0.14],
                [6.6, 20.3, 0.7, 0.26, 0.16],
                [7.95, 20.72, 0.4, 0.3, 0.12],
            ],
            plant: [[6.2, 20.72, 0.5, 0.18, 0.1]],
        },
    },
];

function addRoofworks(put: Put): void {
    for (const plan of MACHINES) addRoofPlan(put, plan);
    put(new CylinderGeometry(0.2, 0.2, 0.2, 12), '#eceae4', [13.45, ANIMATION_ROOF + 0.09, 19.8]);
    for (const x of [9.75, 10.1, 10.45]) {
        put(new CylinderGeometry(0.14, 0.14, 0.5, 10), '#d9dcda', [x, 0.61, 11.45]);
        put(new CylinderGeometry(0.03, 0.13, 0.05, 10), '#c5c9c8', [x, 0.885, 11.45]);
    }
}

// The covered way beside the cinema, open below for its guests.
const PORCH = { across: [9.56, 11.05], along: [11.15, 13.65] } as const;
const PORCH_POSTS = [11.2, 12.4, 13.6].flatMap((z) => [10.36, 11].map((x) => [x, z] as const));

function addPorch(put: Put): void {
    addBox(put, '#bdb6a8', PORCH.across, [0.34, 0.4], PORCH.along);
    addBox(put, '#b8332e', [11, 11.07], [0.32, 0.42], PORCH.along);
    for (const [x, z] of PORCH_POSTS)
        addBox(put, CREAM, [x - 0.02, x + 0.02], [0, 0.35], [z - 0.02, z + 0.02]);
}

export function addHollywoodBoulevard(pieces: Pieces): void {
    for (const row of ROWS) addShops(pieces, row);
    const put = pieces.group(0, 0);
    for (const block of BLOCKS) addBlockHouse(put, block);
    addCorner(put);
    addRibs(put);
    addHollywoodSigns(pieces);
    addRoofworks(put);
    addPorch(put);
    // The hip at the east end of the tiled row
    addBox(put, '#e0c295', [16.18, 16.62], [0, 0.58], [14.45, 15.12]);
    put(slopes(0.56, 0.2, 0.8, 0.2), TILE, [16.4, 0.68, 14.78]);
}

const post = ([x, z]: readonly [number, number]) =>
    flatOf(rectangle([x - 0.03, x + 0.03], [z - 0.03, z + 0.03]));

export const boulevardFootprints = (): readonly Flat[] => [
    ...ROWS.map(shopsFootprint),
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    flatOf(rectangle([CORNER.x - 0.27, CORNER.x + 0.27], [CORNER.z - 0.27, CORNER.z + 0.28])),
    flatOf(rectangle([8.65, 9.6], [15, 15.24])),
    flatOf(rectangle([9.5, 10.24], [14.4, 15.1])),
    flatOf([
        [6.2, 17.7],
        [6.25, 17.3],
        [6.5, 17.02],
        [7, 17.02],
        [7.25, 17.3],
        [7.3, 17.7],
    ]),
    flatOf(rectangle([11.36, 13.76], [17.02, 17.6])),
    flatOf(rectangle([16.16, 16.64], [14.44, 15.13])),
    flatOf(rectangle([9.56, 10.62], [11.3, 11.62])),
    ...PORCH_POSTS.map(post),
    ...signFootprints(),
];
export const boulevardRoofs = (): readonly Flat[] => [
    ...ROWS.map(shopsOverhang),
    flatOf(rectangle([PORCH.across[0], 11.08], PORCH.along)),
    flatOf(rectangle([6.03, 7.47], [16.84, 17.7])),
    ...signRoofs(),
];
