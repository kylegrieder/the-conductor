import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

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
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { wedge } from './shapes';

const [PEACH, SALMON, BRICK, TEAL] = ['#e3b39b', '#dfa488', '#a4553f', '#5c9a9c'];
const FIN = '#3f94a0';

const BLOCKS: readonly Block[] = [
    // The Sepulveda Building, with its slanting wall towards the gate
    {
        outline: [
            [-3.3, 4.87],
            [-3.25, 4.81],
            [-2.35, 5.61],
            [-2.1, 5.64],
            [-2.1, 8.57],
            [-2.92, 8.58],
            [-2.91, 7.71],
            [-3.3, 7.7],
        ],
        high: 0.82,
        wall: '#e3d7bc',
        roof: TAR,
        windows: WALL.arcade,
        rim: '#cfc3a8',
    },
    // Its low neighbour beside the bridge
    {
        outline: [
            [-2.07, 8.6],
            [-1.25, 8.6],
            [-1.25, 9.34],
            [-2.07, 9.34],
        ],
        high: 0.92,
        wall: CREAM,
        roof: TAR,
        windows: WALL.arcade,
        rim: '#cfc3a8',
    },
    // The Elysian Arcade
    {
        outline: [
            [-1.24, 8.58],
            [-0.8, 8.57],
            [-0.8, 12.5],
            [-0.95, 12.6],
            [-2.3, 12.6],
            [-2.33, 13.87],
            [-3.02, 14.04],
            [-4.28, 14],
            [-4.28, 10.36],
            [-3.89, 10.35],
            [-3.91, 9.57],
            [-2.94, 9.57],
            [-2.93, 8.62],
            [-2.08, 8.62],
            [-2.08, 9.36],
            [-1.24, 9.36],
        ],
        high: 0.86,
        wall: '#cbb79c',
        roof: TAR,
        rim: '#d8b8a0',
    },
    {
        outline: [
            [-3.95, 12.95],
            [-2.37, 11.94],
            [-1.29, 11.52],
            [-0.8, 11.47],
            [-0.8, 10.2],
            [-2.85, 10.2],
            [-2.85, 12],
            [-3.98, 12.8],
        ],
        from: 0.8,
        high: 1.06,
        wall: '#d8b8a0',
        roof: '#b3b2ac',
        rim: '#e0c4ae',
    },
    // The foot of the bridge
    {
        outline: [
            [-0.81, 9.33],
            [-0.5, 9.33],
            [-0.5, 10.01],
            [-0.81, 10.01],
        ],
        high: 0.72,
        wall: '#dcc9a0',
        roof: TAR,
    },
    // The Fountain Pump Room
    {
        outline: [
            [-3.1, 19.15],
            [-3.04, 18.55],
            [-3.51, 18.42],
            [-3.55, 18.74],
            [-3.65, 18.81],
            [-3.68, 19.06],
            [-3.23, 19.13],
            [-3.22, 19.3],
            [-3.12, 19.32],
        ],
        high: 0.56,
        wall: '#efece2',
        windows: WALL.arcade,
        roof: '#c9c8c2',
        rim: '#f4f2ea',
    },
];

const ROWS: readonly ShopRow[] = [
    // The lockers, between two houses in the Mission style
    {
        from: [-1.77, 8.56],
        to: [-1.77, 6.52],
        depth: 0.36,
        shops: [
            { width: 0.75, high: 0.94, wall: PEACH, trim: CREAM, tiled: true, balcony: true },
            {
                width: 0.85,
                high: 0.86,
                wall: FIN,
                trim: '#8cc3c4',
                pattern: WALL.bare,
                ribs: { count: 7, colour: '#6db3b6' },
            },
            { width: 0.45, high: 0.9, wall: CREAM, trim: '#c98f72', tiled: true },
        ],
    },
    // Along the street, north of the bridge
    {
        from: [-0.49, 9.32],
        to: [-0.48, 8.56],
        depth: 0.36,
        shops: [
            {
                width: 1,
                high: 0.98,
                wall: '#e6cfa6',
                trim: '#7a5a3c',
                board: '#4d6a4a',
                awning: ['#4d7a5a', '#e9e2cc'],
                parapet: 'curved',
            },
        ],
    },
    // Along the street, from the circle to the bridge
    {
        from: [-0.48, 12.56],
        to: [-0.49, 10.02],
        depth: 0.36,
        shops: [
            { width: 0.72, high: 1.12, wall: SALMON, trim: '#6a4a3c', balcony: true, tiled: true },
            {
                width: 0.6,
                high: 0.98,
                wall: TEAL,
                trim: '#e6e2cf',
                pattern: WALL.deco,
                board: '#d9a93f',
                awning: ['#e9e6da', '#d4dcd6'],
                parapet: 'stepped',
            },
            { width: 0.62, high: 1.1, wall: CREAM, trim: '#8a6a4a', tiled: true, balcony: true },
            {
                width: 0.55,
                high: 1.02,
                wall: BRICK,
                trim: '#e3d3b4',
                pattern: WALL.brick,
                awning: ['#8a2f2a', '#e7dcc2'],
                parapet: 'curved',
            },
        ],
    },
    // Towards the circle, with a tiled tower in the middle
    {
        from: [-0.72, 12.92],
        to: [-0.49, 12.6],
        depth: 0.3,
        shops: [{ width: 1, high: 1.05, wall: '#e8c9a0', trim: '#7a5a3c' }],
    },
    {
        from: [-2.32, 12.8],
        to: [-0.73, 12.93],
        depth: 0.34,
        shops: [
            { width: 0.3, high: 0.86, wall: CREAM, trim: '#8a6a4a' },
            { width: 0.72, high: 1.24, wall: '#e8c9a0', trim: TILE, tiled: true, balcony: true },
            { width: 0.6, high: 0.96, wall: SALMON, trim: CREAM, tiled: true },
        ],
    },
];

// The two tiled wings of the café on the circle.
const WINGS = [
    { x: -3.42, z: 14.25, turn: -0.62, wide: 0.42, long: 0.86, high: 0.5 },
    { x: -4.08, z: 14.32, turn: 0.95, wide: 0.36, long: 0.68, high: 0.56 },
] as const;

function addFiddlers(pieces: Pieces): void {
    for (const { x, z, turn, wide, long, high } of WINGS) {
        const put = pieces.group(x, z, 1, { turn: -turn });
        const walls = new BoxGeometry(long, high, wide);
        put(walls, '#ead9b6', [0, high / 2, 0], undefined, WALL.arcade);
        const roof = wedge(wide + 0.1, 0.17, long + 0.06).rotateY(Math.PI / 2);
        put(roof, '#86483a', [0, high, 0]);
        put(new BoxGeometry(long * 0.9, 0.014, 0.14), '#7d2f2c', [0, 0.36, wide / 2 + 0.06]);
    }
}

const TURRET = { x: -1.92, z: 6.05 } as const;

// The tiled turret on the corner of the Sepulveda Building, and tiles beside the bridge.
function addSepulvedaRoofs(put: Put): void {
    const { x, z } = TURRET;
    const walls = new CylinderGeometry(0.24, 0.24, 1.02, 8).rotateY(Math.PI / 8);
    put(walls, PEACH, [x, 0.51, z], undefined, WALL.arcade);
    put(new CylinderGeometry(0.28, 0.26, 0.04, 8).rotateY(Math.PI / 8), CREAM, [x, 1.03, z]);
    put(new ConeGeometry(0.31, 0.2, 8).rotateY(Math.PI / 8), TILE, [x, 1.15, z]);
    put(new BoxGeometry(0.4, 0.8, 0.46), PEACH, [x - 0.02, 0.4, 6.3]);
    addTileHip(put, [-2.05, -1.72, 8.64, 9.3], 0.93, 0.05);
    for (const [ux, uz, wide, deep] of [
        [-2.7, 6.3, 0.3, 0.4],
        [-2.6, 7.4, 0.22, 0.3],
        [-1.8, 10.8, 0.4, 0.3],
        [-3.5, 11.2, 0.3, 0.7],
        [-2.8, 13.1, 0.3, 0.3],
    ] as const) {
        put(new BoxGeometry(wide, 0.1, deep), '#c4c6c2', [
            ux,
            ux > -2 ? 1.1 : uz < 8 ? 0.86 : 0.91,
            uz,
        ]);
    }
}

export function addBuenaWest(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    BLOCKS.forEach((block) => addBlockHouse(put, block));
    ROWS.forEach((row) => addShops(pieces, row));
    addFiddlers(pieces);
    addSepulvedaRoofs(put);
}

export const buenaWestFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    ...ROWS.map(shopsFootprint),
    ...WINGS.map(({ x, z, turn, wide, long }) =>
        placed({ x, z, turn: -turn }, [
            [-long / 2, -wide / 2],
            [long / 2, -wide / 2],
            [long / 2, wide / 2],
            [-long / 2, wide / 2],
        ]),
    ),
    placed({ ...TURRET, turn: 0 }, [
        [-0.23, -0.23],
        [0.23, -0.23],
        [0.23, 0.5],
        [-0.23, 0.5],
    ]),
];
export const buenaWestRoofs = (): readonly Flat[] => ROWS.map(shopsOverhang);
