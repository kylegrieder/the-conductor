import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { addShops, CREAM, shopsFootprint, shopsOverhang, TILE, type ShopRow } from './buena-fronts';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';

const [WHITE_ROOF, NAVY, TEAL, WARM] = ['#d5d3cb', '#2e3f6e', '#5f9a92', '#e2cfa8'];

// The fronts along both pavements of the boulevard, and round the corner towards the campus.
const ROWS: readonly ShopRow[] = [
    // The north side: a stepped cream front, a plain one and the red diner
    {
        from: [4.92, 15.24],
        to: [8.56, 15.24],
        depth: 1.1,
        shops: [
            {
                width: 1.55,
                high: 0.82,
                wall: '#ecdcb8',
                trim: '#c9a66a',
                pattern: WALL.deco,
                parapet: 'stepped',
                ribs: { count: 6, colour: CREAM },
            },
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
    // The cinema behind the northern fronts
    {
        outline: rectangle([4.9, 9.56], [10.42, 14.16]),
        high: 0.9,
        wall: '#d8c4a0',
        roof: '#c9b596',
        rim: CREAM,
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
        high: 1.12,
        wall: '#e6d6b0',
        roof: WHITE_ROOF,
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
        high: 1.1,
        wall: '#ede3c4',
        roof: '#c4b89c',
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

// The rounded, striped front of the theatre, with its pylon and marquee.
function addStreamlined(put: Put): void {
    const x = 6.75;
    for (const [low, high, radius, colour] of [
        [0, 0.3, 0.52, '#cbbd98'],
        [0.3, 0.42, 0.68, NAVY],
        [0.42, 0.5, 0.7, '#f4ecd4'],
        [0.5, 0.98, 0.56, '#ede3c4'],
        [0.98, 1.04, 0.6, NAVY],
    ] as const) {
        const drum = new CylinderGeometry(radius, radius, high - low, 20);
        put(drum, colour, [x, (low + high) / 2, 17.55]);
    }
    for (const y of [0.6, 0.72, 0.84]) {
        put(new CylinderGeometry(0.568, 0.568, 0.03, 20), NAVY, [x, y, 17.55]);
        addBox(put, NAVY, [4.7, 6.2], [y, y + 0.03], [17.58, 17.672]);
    }
    addBox(put, '#f4ecd4', [x - 0.09, x + 0.09], [0.9, 1.42], [17.1, 17.6]);
    for (const side of [-0.085, 0.085])
        addBox(put, '#b0302e', [x + side - 0.015, x + side + 0.015], [1, 1.46], [17.06, 17.6]);
    for (const dx of [-0.24, 0, 0.24])
        addBox(put, '#39474a', [x + dx - 0.08, x + dx + 0.08], [0.02, 0.26], [17, 17.12]);
}

// The curved white canopy over the way in to the animation building, and the fin that cuts it.
function addAnimationDoor(put: Put): void {
    addBox(put, '#6f7f86', [11.38, 13.74], [0, 0.42], [17.3, 17.6]);
    addBox(put, WARM, [11.38, 13.74], [0.42, 1.16], [17.36, 17.6]);
    for (const [x, reach, y] of [
        [11.75, 0.3, 0.5],
        [12.2, 0.42, 0.47],
        [12.65, 0.36, 0.5],
        [13.1, 0.3, 0.54],
        [13.5, 0.38, 0.5],
    ] as const) {
        addBox(put, '#eef0ee', [x - 0.23, x + 0.23], [y, y + 0.05], [17.4 - reach, 17.45]);
        addBox(
            put,
            '#b9c4c6',
            [x - 0.012, x + 0.012],
            [0, y + 0.01],
            [17.44 - reach, 17.47 - reach],
        );
    }
    addBox(put, '#5d86b4', [12.72, 12.86], [0.48, 1.5], [17.12, 17.62]);
    addBox(put, '#eef0ee', [12.7, 12.88], [1.46, 1.52], [17.1, 17.64]);
}

// Ducts and air units on the flat roofs, as they lie in the aerial photographs.
function addRoofworks(put: Put): void {
    const tan = '#cfae88';
    for (const [across, along] of [
        [
            [10.2, 10.32],
            [18.5, 19.9],
        ],
        [
            [10.8, 11.7],
            [18.42, 18.54],
        ],
        [
            [11.62, 11.74],
            [18.42, 19.8],
        ],
        [
            [14.1, 14.22],
            [18.4, 19.8],
        ],
        [
            [14.1, 14.9],
            [18.4, 18.52],
        ],
        [
            [15.7, 15.82],
            [18.6, 19.8],
        ],
        [
            [13.55, 13.67],
            [19.1, 21],
        ],
        [
            [9.8, 10.2],
            [20.3, 21.3],
        ],
    ] as const) {
        addBox(put, tan, across, [1.1, 1.24], along);
    }
    for (const [x, z] of [
        [10.9, 19.8],
        [14.8, 19.9],
        [12.4, 20.8],
        [15.4, 21],
        [5.7, 19.3],
        [6.4, 20.2],
    ] as const) {
        addBox(put, '#b9bdb0', [x - 0.35, x + 0.35], [1.08, 1.27], [z - 0.14, z + 0.14]);
    }
    put(new CylinderGeometry(0.2, 0.2, 0.18, 12), '#eceae4', [13.1, 1.2, 19.95]);
    for (const x of [9.75, 10.1, 10.45]) {
        put(new CylinderGeometry(0.14, 0.14, 0.5, 10), '#d9dcda', [x, 0.61, 11.45]);
        put(new CylinderGeometry(0.03, 0.13, 0.05, 10), '#c5c9c8', [x, 0.885, 11.45]);
    }
}

// The covered way beside the cinema, open below for its guests.
const PORCH = { across: [9.56, 11.05], along: [11.15, 13.65] } as const;
const PORCH_POSTS = [11.2, 12.4, 13.6].flatMap((z) => [10.36, 11].map((x) => [x, z] as const));

function addPorch(put: Put): void {
    addBox(put, '#c9b596', PORCH.across, [0.34, 0.4], PORCH.along);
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
    addStreamlined(put);
    addAnimationDoor(put);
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
];
export const boulevardRoofs = (): readonly Flat[] => [
    ...ROWS.map(shopsOverhang),
    flatOf(rectangle([PORCH.across[0], 11.08], PORCH.along)),
    flatOf(rectangle([6.03, 7.47], [16.84, 17.7])),
    flatOf(rectangle([12.7, 12.88], [17, 17.6])),
];
