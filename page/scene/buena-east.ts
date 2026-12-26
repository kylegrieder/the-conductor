import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import {
    addShops,
    addTileHip,
    CREAM,
    shopsFootprint,
    shopsOverhang,
    TAR,
    TILE,
    type ShopRow,
} from './buena-fronts';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';

const [PEACH, SAND, WHITE] = ['#e3b39b', '#d9b894', '#d8d6ce'];

const BLOCKS: readonly Block[] = [
    // The block beside the gate, whose western part is lower
    {
        outline: [
            [2.3, 5.36],
            [3.2, 5.28],
            [3.2, 6.1],
            [2.96, 6.06],
            [2.3, 5.94],
        ],
        high: 0.6,
        wall: SAND,
        roof: '#c9bda6',
        rim: '#e6d2b0',
    },
    {
        outline: [
            [3.2, 5.2],
            [3.45, 5.17],
            [3.87, 4.82],
            [4.35, 5.12],
            [5.32, 5.17],
            [5.71, 5.03],
            [5.89, 5.12],
            [5.91, 7.13],
            [3.16, 7.1],
            [3.15, 6.79],
            [2.98, 6.62],
            [3, 6.34],
            [3.2, 6.34],
        ],
        high: 0.9,
        wall: SAND,
        roof: TAR,
        windows: WALL.arcade,
        rim: '#e6d2b0',
    },
    // The Five & Dime, kept low enough for the monorail to pass
    {
        outline: [
            [1.5, 8],
            [2, 7.5],
            [3.02, 7.18],
            [5.9, 7.17],
            [5.9, 8.07],
            [5.72, 8.08],
            [5.72, 9.42],
            [4.28, 9.42],
            [4.26, 9.3],
            [1.5, 9.3],
        ],
        high: 0.92,
        wall: '#e2d4ba',
        roof: '#c6c5bf',
        rim: '#e9ddc6',
    },
    // Big Top Toys, under the monorail
    {
        outline: [
            [1.18, 9.32],
            [4.26, 9.32],
            [4.26, 10.15],
            [1.18, 10.15],
        ],
        high: 0.82,
        wall: '#d8c49a',
        roof: WHITE,
        rim: '#e6d6b2',
    },
];

const ROWS: readonly ShopRow[] = [
    {
        from: [2.02, 5.36],
        to: [2.02, 6.12],
        depth: 0.3,
        shops: [
            {
                width: 1,
                high: 0.76,
                wall: '#b0654c',
                trim: CREAM,
                pattern: WALL.brick,
                parapet: 'curved',
            },
        ],
    },
    {
        from: [2.04, 6.13],
        to: [2.98, 6.3],
        depth: 0.26,
        shops: [
            { width: 1, high: 0.74, wall: PEACH, trim: CREAM, awning: ['#d9812f', '#e9c08a'] },
            { width: 0.9, high: 0.8, wall: CREAM, trim: '#8a6a4a', tiled: true },
        ],
    },
    // The Five & Dime's two streets, with its entrance across the corner
    {
        from: [2.98, 7.13],
        to: [1.68, 7.13],
        depth: 0.5,
        shops: [
            { width: 0.8, high: 1.16, wall: '#e6e2cf', trim: '#4f5a4c', tiled: true },
            { width: 0.3, high: 1.32, wall: PEACH, trim: '#c98f72', pattern: WALL.bare },
        ],
    },
    {
        from: [1.67, 7.14],
        to: [1.12, 7.7],
        depth: 0.42,
        shops: [
            {
                width: 1,
                high: 0.72,
                wall: CREAM,
                trim: '#4b463c',
                pattern: WALL.bare,
                board: '#3f8a4c',
                parapet: 'curved',
            },
        ],
    },
    {
        from: [1.12, 7.72],
        to: [1.13, 9.32],
        depth: 0.5,
        shops: [
            { width: 0.85, high: 1.02, wall: PEACH, trim: CREAM, tiled: true, balcony: true },
            {
                width: 0.75,
                high: 0.94,
                wall: '#e0cda4',
                trim: '#7a5a3c',
                awning: ['#3f7a5c', '#efe6cf'],
                parapet: 'stepped',
            },
        ],
    },
];

const PORCH = { west: 1.5, east: 2, north: 5.34, south: 6.1 } as const;
const PORCH_POSTS = [5.38, 5.72, 6.06].map((z) => [PORCH.west + 0.03, z] as const);

function addPorch(put: Put): void {
    const { west, east, north, south } = PORCH;
    addTileHip(put, [west, east, north, south], 0.42, 0.09);
    for (const [x, z] of PORCH_POSTS) {
        put(new CylinderGeometry(0.022, 0.026, 0.41, 7), CREAM, [x, 0.205, z]);
    }
}

// Ducts and plant on the flat roofs, and tiles where the Five & Dime turns its corners.
function addRoofs(put: Put): void {
    for (const [x, z, wide, deep, y] of [
        [4.5, 5.75, 0.95, 0.5, 0.95],
        [4.9, 7.95, 0.34, 1, 0.96],
        [3.4, 8.05, 1.9, 0.1, 0.96],
        [2.5, 8.75, 0.1, 0.8, 0.96],
        [3.5, 8.72, 1.6, 0.09, 0.96],
    ] as const) {
        put(new BoxGeometry(wide, 0.1, deep), '#b4bcc0', [x, y, z]);
    }
    addTileHip(put, [1.14, 1.8, 7.95, 8.5], 1.16, 0.08);
    put(new BoxGeometry(0.62, 0.3, 0.5), PEACH, [1.47, 1.01, 8.22]);
    put(new BoxGeometry(0.3, 0.06, 0.4), TILE, [1.92, 1.36, 7.38]);
}

// Three green umbrellas on the patio beside the café.
export const PATIO = [
    [2.2, 6.62],
    [2.5, 6.72],
    [2.78, 6.86],
] as const;

export function addBuenaEast(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    BLOCKS.forEach((block) => addBlockHouse(put, block));
    ROWS.forEach((row) => addShops(pieces, row));
    addPorch(put);
    addRoofs(put);
}

export const buenaEastFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    ...ROWS.map(shopsFootprint),
    ...PORCH_POSTS.map(([x, z]) => circle(x, z, 0.04)),
    ...PATIO.map(([x, z]) => circle(x, z, 0.1)),
];
export const buenaEastRoofs = (): readonly Flat[] => {
    const { west, east, north, south } = PORCH;
    return [
        ...ROWS.map(shopsOverhang),
        [west, north, east, north, east, south, west, south],
        ...PATIO.map(([x, z]) => circle(x, z, 0.19)),
    ];
};
