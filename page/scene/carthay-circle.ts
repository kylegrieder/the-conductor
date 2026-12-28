import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addTileHip, shed, TILE } from './buena-fronts';
import { octagon } from './carthay-tower';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { addNeon } from './neon';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [WHITE, SHADE, GILT] = ['#f1e9d8', '#ddd2bb', '#c9a24a'];
const [MARQUEE, CLOTH, DARK] = ['#22305a', '#6e2430', '#3a2c28'];
const ROOF = '#a8a6a0';

const BLOCKS: readonly Block[] = [
    // The theatre, whose south-east corner is cut off at a slant
    {
        outline: [
            [-0.45, 18.62],
            [-0.35, 18.4],
            [0.15, 18.05],
            [0.3, 17.72],
            [2.1, 17.66],
            [2.42, 17.95],
            [2.45, 18.7],
            [2.53, 18.9],
            [2.5, 19.42],
            [2.35, 19.6],
            [1.5, 20.4],
            [0.7, 20.38],
            [0.62, 20.26],
            [-0.45, 20.25],
        ],
        high: 1,
        wall: WHITE,
        roof: ROOF,
        windows: WALL.deco,
        rim: SHADE,
    },
    // The kitchens behind, under a slanting roof
    {
        outline: [
            [2.38, 19.62],
            [2.58, 19.81],
            [1.58, 20.7],
            [1.4, 20.5],
        ],
        high: 0.72,
        wall: '#e2d8c4',
        roof: '#8f9190',
    },
    // The lower wings, whose tiles are added on top
    {
        outline: [
            [0.32, 17.3],
            [1.86, 17.27],
            [1.86, 17.6],
            [2.1, 17.68],
            [0.3, 17.74],
        ],
        high: 0.62,
        wall: WHITE,
        roof: ROOF,
        windows: WALL.arcade,
    },
    {
        outline: [
            [-1.2, 18.64],
            [-0.44, 18.63],
            [-0.44, 20.24],
            [-1.22, 20.26],
        ],
        high: 0.62,
        wall: WHITE,
        roof: ROOF,
        windows: WALL.arcade,
    },
];

const TURRET = { x: -0.15, z: 18.05 } as const;
// The doors face north-west, across the circle to the street.
const DOORS = { x: -0.15, z: 18.05, turn: -2.45 } as const;

function addEntrance(pieces: Pieces): void {
    const turret = pieces.group(TURRET.x, TURRET.z);
    const walls = octagon(0.35, 0.35, 0.94);
    turret(walls, WHITE, [0, 0.47, 0], undefined, WALL.arcade);
    turret(octagon(0.4, 0.38, 0.04), SHADE, [0, 0.95, 0]);
    turret(new ConeGeometry(0.42, 0.2, 8).rotateY(Math.PI / 8), TILE, [0, 1.07, 0]);
    turret(new ConeGeometry(0.02, 0.1, 5), GILT, [0, 1.21, 0]);
    const put = pieces.group(DOORS.x, DOORS.z, 1, { turn: DOORS.turn });
    put(new BoxGeometry(0.34, 0.3, 0.05), DARK, [0, 0.15, 0.32]);
    for (const x of [-0.1, 0, 0.1]) {
        put(new BoxGeometry(0.075, 0.24, 0.012), '#b98a4a', [x, 0.13, 0.35]);
    }
    // The marquee, a blue box with white boards and a gilded fan on top
    put(new BoxGeometry(0.52, 0.12, 0.26), MARQUEE, [0, 0.42, 0.44]);
    put(new BoxGeometry(0.44, 0.07, 0.012), '#f4f1e6', [0, 0.42, 0.573], undefined, WALL.glass);
    for (const side of [-1, 1]) {
        put(
            new BoxGeometry(0.012, 0.07, 0.19),
            '#f4f1e6',
            [side * 0.263, 0.42, 0.44],
            undefined,
            WALL.glass,
        );
    }
    put(new BoxGeometry(0.55, 0.016, 0.29), GILT, [0, 0.487, 0.44]);
    put(new BoxGeometry(0.55, 0.016, 0.29), GILT, [0, 0.356, 0.44]);
    for (const y of [0.36, 0.49])
        addNeon(put, '#ffd36a', [
            [-0.28, y, 0.3],
            [-0.28, y, 0.59],
            [0.28, y, 0.59],
            [0.28, y, 0.3],
        ]);
    for (let i = 0; i < 7; i++) {
        const angle = ((i - 3) / 3) * 1.25;
        const reach = 0.2 - Math.abs(i - 3) * 0.02;
        const tip = [Math.sin(angle) * reach, 0.495 + Math.cos(angle) * reach, 0.5] as const;
        addTimber(put, GILT, [0, 0.49, 0.5], tip, 0.018);
    }
}

// Clay tiles and dark red cloth along the terraces of both wings.
function addWings(put: Put): void {
    put(shed(1.6, 0.14, 0.5), TILE, [1.09, 0.615, 17.5], (roof) => {
        roof.rotation.y = Math.PI;
    });
    put(shed(1.66, 0.14, 0.62), TILE, [-0.86, 0.615, 19.45], (roof) => {
        roof.rotation.y = -Math.PI / 2;
    });
    for (const [x, z, wide, deep] of PORCHES) {
        put(new BoxGeometry(wide, 0.02, deep), CLOTH, [x, 0.42, z]);
        const along = wide > deep;
        for (let i = 0; i <= 8; i++) {
            const step = (i / 8 - 0.5) * (along ? wide : deep);
            const size = along ? ([0.015, 0.025, deep] as const) : ([wide, 0.025, 0.015] as const);
            const at = along ? ([x + step, 0.436, z] as const) : ([x, 0.436, z + step] as const);
            put(new BoxGeometry(...size), '#8a3440', at);
        }
    }
    for (const [x, z] of PORCH_POSTS) {
        put(new CylinderGeometry(0.018, 0.022, 0.41, 6), WHITE, [x, 0.205, z]);
    }
}

const PORCHES = [
    [1.4, 17.09, 2.14, 0.4],
    [-1.42, 19.46, 0.4, 1.64],
] as const;
const PORCH_POSTS: readonly (readonly [number, number])[] = [
    ...[0.36, 0.88, 1.4, 1.92, 2.44].map((x) => [x, 16.92] as const),
    ...[18.67, 19.2, 19.73, 20.25].map((z) => [-1.59, z] as const),
];

// Pinnacles and plant that break the line of the flat roof.
function addRoof(put: Put): void {
    addTileHip(put, [2.05, 2.42, 17.72, 18.05], 1.04, 0.1);
    for (const [x, z] of [
        [0.35, 17.78],
        [1.2, 17.74],
        [2.46, 18.75],
        [2.44, 19.4],
        [1.48, 20.34],
        [-0.4, 20.2],
        [-0.4, 19.4],
    ] as const) {
        put(new BoxGeometry(0.08, 0.1, 0.08), WHITE, [x, 1.07, z]);
        put(new ConeGeometry(0.045, 0.12, 6), WHITE, [x, 1.18, z]);
    }
    for (const [x, z, wide, deep] of [
        [1.15, 18.35, 0.28, 0.6],
        [1.75, 18.2, 0.26, 0.7],
        [0, 19.55, 0.24, 0.6],
        [1.2, 19.5, 0.5, 0.3],
    ] as const) {
        put(new BoxGeometry(wide, 0.09, deep), '#c9c4b6', [x, 1.045, z]);
    }
}

export function addCarthayCircle(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    BLOCKS.forEach((block) => addBlockHouse(put, block));
    addWings(put);
    addRoof(put);
    addEntrance(pieces);
}

export const carthayFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    circle(TURRET.x, TURRET.z, 0.36),
    placed(DOORS, [
        [-0.18, 0.2],
        [0.18, 0.2],
        [0.18, 0.37],
        [-0.18, 0.37],
    ]),
    ...PORCH_POSTS.map(([x, z]) => circle(x, z, 0.035)),
];
export const carthayRoofs = (): readonly Flat[] => [
    ...PORCHES.map(([x, z, wide, deep]) =>
        placed({ x, z, turn: 0 }, [
            [-wide / 2, -deep / 2],
            [wide / 2, -deep / 2],
            [wide / 2, deep / 2],
            [-wide / 2, deep / 2],
        ]),
    ),
    placed(DOORS, [
        [-0.28, 0.2],
        [0.28, 0.2],
        [0.28, 0.6],
        [-0.28, 0.6],
    ]),
];
