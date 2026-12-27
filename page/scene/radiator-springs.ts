import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { addNeon } from './neon';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addTyreFinial } from './route-66-signs';
import { addFence, addTimber } from './timber';

type Spot = readonly [x: number, z: number];

const STUCCO = '#e6d6b4';
const GREEN = '#3e8a72';
const NEON_GREEN = '#35e08a';

const square = ([x, z]: Spot, half: number, turn: number): readonly Spot[] =>
    [0, 1, 2, 3].map((i) => {
        const angle = turn + Math.PI / 4 + (i * Math.PI) / 2;
        const reach = half * Math.SQRT2;
        return [x + Math.cos(angle) * reach, z + Math.sin(angle) * reach];
    });

const RAMONES: readonly Block[] = [
    {
        outline: [
            [1.68, 41.4],
            [2.42, 40.72],
            [2.72, 40.62],
            [2.98, 40.72],
            [3.52, 41.32],
            [3.6, 41.5],
            [2.5, 42.3],
        ],
        high: 0.72,
        wall: STUCCO,
        roof: '#b9bab4',
        windows: WALL.ribbon,
        rim: '#efe6cc',
    },
    {
        outline: [
            [2.6, 42.24],
            [3.62, 41.48],
            [3.85, 41.45],
            [4.28, 41.98],
            [3.36, 42.62],
            [2.9, 42.66],
        ],
        high: 0.52,
        wall: '#dccba6',
        roof: '#c3c4be',
        windows: WALL.ribbon,
        rim: '#efe6cc',
    },
    ...(
        [
            [1.98, 40.9],
            [3.4, 40.95],
        ] as const
    ).map((at) => ({
        outline: square(at, 0.2, 0.69),
        high: 0.58,
        wall: STUCCO,
        roof: '#777a77',
        rim: '#f1ead6',
    })),
];

// Tubes round the eaves of both halls, which turn the whole shop green at night.
function addRamonesNeon(put: Put): void {
    for (const { outline, high } of RAMONES) {
        const [first] = outline;
        if (!first) continue;
        const rim = [...outline, first].map(([x, z]) => [x, high + 0.012, z] as const);
        addNeon(put, NEON_GREEN, rim, 0.02);
    }
}

// Stepped drums and a slim fin over the corner of Ramone's.
function addRamonesTower(put: Put): void {
    const [x, z] = [2.7, 40.86];
    const steps = [
        [0.27, 0.7, 0.92, STUCCO],
        [0.21, 0.92, 1.12, '#efe4c6'],
        [0.15, 1.12, 1.36, STUCCO],
        [0.1, 1.36, 1.56, '#efe4c6'],
    ] as const;
    for (const [radius, from, to, colour] of steps) {
        put(new CylinderGeometry(radius, radius, to - from, 16), colour, [x, (from + to) / 2, z]);
        put(new CylinderGeometry(radius + 0.015, radius + 0.015, 0.025, 16), GREEN, [x, to, z]);
        const hoop = new TorusGeometry(radius + 0.018, 0.01, 4, 20).rotateX(Math.PI / 2);
        put(hoop, NEON_GREEN, [x, to, z], undefined, WALL.neon);
    }
    const across = [Math.sin(0.69), Math.cos(0.69)] as const;
    const facing = (piece: { rotation: { y: number } }) => {
        piece.rotation.y = -0.88;
    };
    put(new BoxGeometry(0.05, 1.3, 0.16), GREEN, [x - 0.2, 1.05, z - 0.16], facing);
    const letters = new BoxGeometry(0.065, 1.16, 0.06);
    put(letters, '#b83ae0', [x - 0.21, 1.06, z - 0.17], facing, WALL.neon);
    put(new ConeGeometry(0.035, 0.66, 6), GREEN, [x, 1.9, z]);
    for (const side of [-1, 1]) {
        put(
            new BoxGeometry(0.02, 0.4, 0.09),
            '#d9b45a',
            [x + side * across[0] * 0.09, 1.66, z + side * across[1] * 0.09],
            facing,
        );
    }
}

const [IVORY, TILE, TEAL] = ['#eee3c2', '#a8503a', '#2f8a72'];
const LUIGIS: readonly Block[] = [
    {
        outline: [
            [4.72, 38.66],
            [5.1, 38.35],
            [6.02, 39.42],
            [5.42, 39.98],
            [4.94, 39.55],
        ],
        high: 0.55,
        wall: IVORY,
        roof: '#c5c3b8',
        windows: WALL.arcade,
        rim: TILE,
    },
    {
        outline: [
            [4.72, 40.06],
            [5.28, 39.86],
            [6, 39.76],
            [6.75, 40.64],
            [5.8, 41.36],
        ],
        high: 0.72,
        wall: IVORY,
        roof: '#b9b8ae',
        windows: WALL.arcade,
        rim: TILE,
    },
];
// The covered way behind the garage, which runs down to the dance floor.
const LUIGIS_WALK: readonly Spot[] = [
    [6.02, 39.6],
    [6.55, 39.22],
    [7.2, 39.98],
    [6.76, 40.4],
];

function addLuigis(put: Put): void {
    LUIGIS.forEach((block) => addBlockHouse(put, block));
    addBlockHouse(put, {
        outline: LUIGIS_WALK,
        from: 0.44,
        high: 0.5,
        wall: '#b4583a',
        roof: '#d9b8a8',
    });
    for (const [x, z] of LUIGIS_WALK) addTimber(put, '#a89878', [x, 0, z], [x, 0.46, z], 0.04);
    addGarageFront(put);
}

const LINE_OF_TYRES: readonly Spot[] = [
    [4.72, 38.66],
    [4.94, 39.55],
    [4.72, 40.06],
    [5.8, 41.36],
    [5.26, 40.71],
];

// The curved gable, awning and doors where cars roll in from the street.
function addGarageFront(put: Put): void {
    const [x, z] = [4.86, 39.2];
    const facing = (piece: { rotation: { y: number } }) => {
        piece.rotation.y = -1.18;
    };
    const beyond = (out: number): Spot => [x + Math.sin(-1.18) * out, z + Math.cos(-1.18) * out];
    put(new BoxGeometry(0.5, 0.2, 0.06), IVORY, [x, 0.64, z], facing);
    const arch = (radius: number, thick: number) =>
        new CylinderGeometry(radius, radius, thick, 16, 1, false, 0, Math.PI)
            .rotateZ(Math.PI / 2)
            .rotateY(Math.PI / 2);
    put(arch(0.2, 0.06), IVORY, [x, 0.74, z], facing);
    put(arch(0.225, 0.04), TILE, [x, 0.74, z], facing);
    const [sx, sz] = beyond(0.036);
    put(new BoxGeometry(0.34, 0.06, 0.02), '#3fd08a', [sx, 0.7, sz], facing, WALL.neon);
    const [ax, az] = beyond(0.15);
    const awning = new BoxGeometry(0.62, 0.025, 0.24).rotateX(0.4);
    put(awning, TEAL, [ax, 0.42, az], facing);
    const [dx, dz] = beyond(0.09);
    put(new BoxGeometry(0.5, 0.3, 0.02), TEAL, [dx, 0.15, dz], facing);
    put(new BoxGeometry(0.42, 0.1, 0.03), '#33505c', [dx, 0.22, dz], facing);
    for (const [tx, tz] of LINE_OF_TYRES) addTyreFinial(put, tx, tz > 39.8 ? 0.72 : 0.55, tz);
}

const CURIOS = { x: 3.52, z: 37.3, turn: -0.88 } as const;
const ROAD_SIGNS = ['#c23a34', '#f1ede2', '#e6cf3a', '#f1ede2', '#2f5fae'];
const PUMPS = [
    [0.36, '#c23a34'],
    [0.5, '#2f5fae'],
    [0.64, '#e6cf3a'],
] as const;

// A shop of old boards, with tall blank billboards along its roof and three old petrol pumps.
function addCurios(pieces: Pieces): void {
    const { x, z, turn } = CURIOS;
    const put = pieces.group(x, z, 1, { turn });
    const [board, sign] = ['#7d5a40', '#c8a067'];
    put(new BoxGeometry(1.16, 0.46, 0.92), board, [0, 0.23, 0], undefined, WALL.planks);
    put(new BoxGeometry(1.2, 0.03, 0.96), '#cfcbc0', [0, 0.475, 0]);
    put(new BoxGeometry(1.24, 0.03, 0.24), '#6f4a34', [0, 0.38, 0.56]);
    for (const side of [-0.58, -0.2, 0.2, 0.58]) {
        put(new BoxGeometry(0.03, 0.38, 0.03), '#5d4030', [side, 0.19, 0.66]);
    }
    put(new BoxGeometry(1.2, 0.03, 0.24), '#9b7a58', [0, 0.015, 0.56]);
    const boards = [
        [0, 0.36, 0.36, sign],
        [-0.38, 0.26, 0.24, '#d8caa0'],
        [0.4, 0.28, 0.28, sign],
    ] as const;
    for (const [at, wide, high, colour] of boards) {
        put(new BoxGeometry(wide, high, 0.03), colour, [at, 0.56 + high / 2, 0.42]);
        for (const row of [0.35, 0.65]) {
            const strip = new BoxGeometry(wide * 0.7, 0.03, 0.035);
            put(strip, '#b8401f', [at, 0.56 + high * row, 0.42], undefined, WALL.neon);
        }
        addTimber(put, '#5d4030', [at, 0.5, 0.22], [at, 0.5 + high, 0.4], 0.02);
    }
    put(new BoxGeometry(0.8, 0.09, 0.03), '#b7c79c', [0, 0.52, 0.66]);
    for (const side of [-0.32, 0.32])
        addTimber(put, '#5d4030', [side, 0.38, 0.66], [side, 0.5, 0.66], 0.02);
    for (const [i, colour] of ['#e8e4da', '#d8542f', '#e6cf3a', '#e8e4da', '#3f7d5a'].entries()) {
        const cap = new CylinderGeometry(0.04, 0.04, 0.02, 8).rotateX(Math.PI / 2);
        put(cap, colour, [-0.48 + i * 0.24, 0.42, 0.69]);
    }
    // Old road signs nailed all over the front, left blank
    for (let i = 0; i < 14; i++) {
        const plate = new CylinderGeometry(0.036, 0.036, 0.014, i % 3 ? 8 : 4).rotateX(Math.PI / 2);
        const colour = ROAD_SIGNS[i % ROAD_SIGNS.length] ?? '#f1ede2';
        put(plate, colour, [-0.53 + (i % 7) * 0.176, 0.13 + (i % 2) * 0.13, 0.468]);
    }
    addNeon(put, '#ffb54a', [
        [-0.62, 0.4, 0.68],
        [0.62, 0.4, 0.68],
    ]);
    put(new BoxGeometry(0.12, 0.4, 0.14), '#7a5a48', [0.42, 0.62, -0.2]);
    for (const [at, colour] of PUMPS) {
        put(new CylinderGeometry(0.03, 0.04, 0.22, 7), colour, [at, 0.11, 0.86]);
        put(new CylinderGeometry(0.028, 0.028, 0.08, 7), '#d9a860', [at, 0.26, 0.86]);
        put(new CylinderGeometry(0.03, 0.03, 0.05, 7), '#f1ede2', [at, 0.33, 0.86]);
    }
}

const TENT: readonly Spot[] = [
    [1.78, 35.27],
    [2.88, 34.42],
    [3.32, 34.94],
    [2.22, 35.8],
];
const ORANGE = '#e8742e';
const SMALL_CONES: readonly Spot[] = [
    [1.68, 33.95],
    [1.32, 34.32],
    [0.98, 34.72],
];
const PARASOLS: readonly Spot[] = [
    [1.52, 35.14],
    [1.72, 34.96],
    [2.95, 33.98],
    [3.62, 34.74],
    [3.72, 35.3],
];

// The white awning and small cones in front of the Cozy Cone Motel.
function addForecourt(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBlockHouse(put, { outline: TENT, from: 0.4, high: 0.44, wall: '#e6e4dc', roof: '#f4f4f0' });
    for (const [x, z] of TENT) addTimber(put, '#d8d4c8', [x, 0, z], [x, 0.41, z], 0.035);
    for (const [x, z] of SMALL_CONES) {
        put(new BoxGeometry(0.2, 0.025, 0.2), '#e8742e', [x, 0.012, z]);
        put(new CylinderGeometry(0.02, 0.085, 0.3, 9), '#f0813c', [x, 0.17, z]);
        put(new CylinderGeometry(0.04, 0.056, 0.07, 9), '#f4eee4', [x, 0.21, z]);
    }
    for (const [x, z] of PARASOLS) {
        put(new CylinderGeometry(0.01, 0.01, 0.3, 4), '#8a7a66', [x, 0.15, z]);
        put(new ConeGeometry(0.15, 0.09, 8), ORANGE, [x, 0.33, z]);
    }
}

const PICKETS = [
    [
        [-1.72, 0, 34.42],
        [-1.32, 0, 34.86],
    ],
    [
        [-1.12, 0, 35.12],
        [-0.84, 0, 35.46],
    ],
] as const;

export function addRadiatorSprings(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    RAMONES.forEach((block) => addBlockHouse(put, block));
    addRamonesTower(put);
    addRamonesNeon(put);
    addLuigis(put);
    addCurios(pieces);
    addForecourt(pieces);
    // The white fence in front of Sarge's hut
    for (const line of PICKETS) {
        addFence(put, line, { colour: '#efece4', height: 0.1, bars: 2, gap: 0.09, thick: 0.012 });
    }
}

const aroundLine = (line: (typeof PICKETS)[number], half: number): Flat => {
    const [[ax, , az], [bx, , bz]] = line;
    const length = Math.hypot(bx - ax, bz - az);
    const [sx, sz] = [((bz - az) / length) * half, ((ax - bx) / length) * half];
    return [ax + sx, az + sz, bx + sx, bz + sz, bx - sx, bz - sz, ax - sx, az - sz];
};

export const springsFootprints = (): readonly Flat[] => [
    ...[...RAMONES, ...LUIGIS].map(({ outline }) => flatOf(outline)),
    placed(CURIOS, [
        [-0.64, -0.5],
        [0.64, -0.5],
        [0.64, 0.7],
        [-0.64, 0.7],
    ]),
    placed(CURIOS, [
        [0.3, 0.7],
        [0.7, 0.7],
        [0.7, 0.92],
        [0.3, 0.92],
    ]),
    ...[...TENT, ...LUIGIS_WALK].map(([x, z]) => circle(x, z, 0.04)),
    ...SMALL_CONES.map(([x, z]) => circle(x, z, 0.14)),
    ...PARASOLS.map(([x, z]) => circle(x, z, 0.03)),
    ...PICKETS.map((line) => aroundLine(line, 0.03)),
];

export const springsRoofs = (): readonly Flat[] => [flatOf(TENT), flatOf(LUIGIS_WALK)];
