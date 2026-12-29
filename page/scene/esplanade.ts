import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { boxFootprint } from './downtown-fronts';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { slopes, wedge } from './shapes';
import { alongLine, addTimber } from './timber';

type Spot = readonly [x: number, z: number];

const [WHITE, CONCRETE] = ['#e8e6e0', '#d3cfc4'];
export const KIOSK = { x: 0.24, z: 0.05, radius: 0.42 } as const;

const BOOTHS: readonly Block[] = [
    [
        [-5.53, -2.42],
        [-5.5, -2.12],
        [-5.32, -1.94],
        [-5.25, -1.98],
        [-5.1, -1.85],
        [-5, -1.94],
        [-4.87, -1.82],
        [-4.79, -1.87],
        [-4.68, -1.77],
        [-4.25, -1.77],
        [-4.27, -2.71],
        [-4.72, -2.71],
        [-4.83, -2.6],
        [-4.9, -2.66],
        [-5.04, -2.54],
        [-5.14, -2.63],
        [-5.23, -2.52],
        [-5.34, -2.58],
    ],
    [
        [-5.54, -1.25],
        [-5.52, -0.9],
        [-5.32, -0.74],
        [-5.25, -0.81],
        [-5.11, -0.66],
        [-5.03, -0.72],
        [-4.88, -0.61],
        [-4.77, -0.7],
        [-4.61, -0.56],
        [-4.21, -0.58],
        [-4.25, -1.52],
        [-4.68, -1.53],
        [-4.8, -1.41],
        [-4.92, -1.47],
        [-5.03, -1.36],
        [-5.14, -1.44],
        [-5.24, -1.32],
        [-5.36, -1.4],
    ],
].map((outline) => ({
    outline: outline.map(([x = 0, z = 0]): Spot => [x, z]),
    high: 0.46,
    wall: WHITE,
    roof: '#d5d4cd',
    windows: WALL.ribbon,
    rim: '#f4f2ec',
}));

const INFORMATION: Block = {
    outline: [
        [-11.05, -1.67],
        [-10.63, -1.67],
        [-10.63, -1.23],
        [-11.05, -1.23],
    ],
    high: 0.34,
    wall: '#e9e2d2',
    roof: '#d9d8d2',
    windows: WALL.ribbon,
    rim: '#f4f2ec',
};

// The little round pavilion in the middle, whose tan roof stands on eight posts.
function addKiosk(pieces: Pieces): void {
    const { x, z, radius } = KIOSK;
    const put = pieces.group(x, z);
    put(new CylinderGeometry(radius, radius + 0.02, 0.05, 24), '#d9d2c4', [0, 0.025, 0]);
    put(new CylinderGeometry(0.17, 0.19, 0.24, 8), '#c98f5a', [0, 0.17, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.29, 0.23, Math.cos(angle) * 0.29] as const;
        put(new CylinderGeometry(0.012, 0.014, 0.37, 5), '#efe9da', at);
    });
    put(new CylinderGeometry(0.35, 0.35, 0.035, 8), '#efe6d0', [0, 0.425, 0]);
    put(new ConeGeometry(0.36, 0.17, 8), '#c79a62', [0, 0.525, 0]);
    put(new ConeGeometry(0.02, 0.1, 5), '#c9a24a', [0, 0.645, 0]);
}

// The long dark green cover over the bag checks beside the bus stops.
const COVER = { x: 9.12, north: -4.1, south: 2.96, wide: 0.52, eaves: 0.33 } as const;
const COVER_POSTS = Array.from({ length: 9 }, (_, i) => -3.98 + i * 0.85).flatMap((z) =>
    [-0.22, 0.22].map((side): Spot => [COVER.x + side, z]),
);

function addCover(put: Put): void {
    const { x, north, south, wide, eaves } = COVER;
    const [long, middle] = [south - north, (north + south) / 2];
    put(wedge(wide, 0.13, long), '#2f6b5a', [x, eaves, middle]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.012, 0.045, long), '#24574a', [
            x + (side * wide) / 2,
            eaves - 0.018,
            middle,
        ]);
    }
    for (const [px, pz] of COVER_POSTS) {
        put(new BoxGeometry(0.022, eaves + 0.012, 0.022), WHITE, [px, eaves / 2 + 0.006, pz]);
    }
}

// The pale blue cover over the bag checks, where the eastern ticket booths used to stand.
const CHECKS = { x: 5.15, north: -2.75, south: 2.9, wide: 0.94, eaves: 0.4 } as const;
const CHECK_POSTS = Array.from({ length: 6 }, (_, i) => -2.4 + i * 0.925).flatMap((z) =>
    [-0.47, 0.47].map((side): Spot => [CHECKS.x + side, z]),
);
// A table and a frame to walk through in each lane.
const CHECK_LANES = Array.from({ length: 6 }, (_, i) => -2.24 + i * 0.925);

function addChecks(put: Put): void {
    const { x, north, south, wide, eaves } = CHECKS;
    const long = south - north;
    put(wedge(wide, 0.13, long), '#8cc4e6', [x, eaves, (north + south) / 2]);
    for (const side of [-1, 1]) {
        const px = x + (side * wide) / 2;
        addTimber(put, WHITE, [px, eaves - 0.006, north], [px, eaves - 0.006, south], 0.02);
    }
    for (const [px, pz] of CHECK_POSTS) {
        put(new BoxGeometry(0.022, eaves, 0.022), WHITE, [px, eaves / 2, pz]);
    }
    for (const z of CHECK_LANES) {
        put(new BoxGeometry(0.34, 0.09, 0.1), '#d5d2c8', [x, 0.045, z - 0.16]);
        for (const side of [-0.07, 0.07]) {
            put(new BoxGeometry(0.03, 0.23, 0.02), '#4f565c', [x, 0.115, z + 0.12 + side]);
        }
        put(new BoxGeometry(0.03, 0.03, 0.16), '#4f565c', [x, 0.245, z + 0.12]);
    }
}

// The boards round the building site west of the entrance.
export const SITE_WALL: readonly Spot[] = [
    [-12.6, 2.35],
    [-11.7, 1.72],
    [-9.9, 1.3],
    [-8.1, 0.95],
    [-6.4, 0.66],
    [-5.2, 0.55],
    [-3.95, 0.62],
    [-3.2, 1],
    [-2.88, 1.6],
    [-2.82, 2.95],
];

function addSiteWall(put: Put): void {
    const line = SITE_WALL.map(([x, z]) => [x, 0.15, z] as const);
    alongLine(line, (from, to) => addTimber(put, '#cdbb9d', from, to, 0.03, 0.3));
    alongLine(line, ([ax, , az], [bx, , bz]) =>
        addTimber(put, '#8f7a5a', [ax, 0.305, az], [bx, 0.305, bz], 0.045, 0.02),
    );
}

// Lamps with three globes, round the edge of the brown square.
const LAMPS: readonly Spot[] = [
    [-2.75, -2.5],
    [-2.2, -1.1],
    [-2.15, 0.75],
    [-2.6, 2.25],
    [3.2, -2.5],
    [2.72, -1.1],
    [2.7, 0.75],
    [2.95, 2.1],
    [-6.6, -1.7],
    [-7.9, -2.35],
    [7, -1.9],
    [7, 1.7],
];

function addLamps(put: Put): void {
    for (const [x, z] of LAMPS) {
        put(new CylinderGeometry(0.01, 0.022, 0.47, 6), '#4d8a80', [x, 0.235, z]);
        put(new BoxGeometry(0.1, 0.014, 0.014), '#4d8a80', [x, 0.41, z]);
        for (const [dx, y] of [
            [-0.045, 0.43],
            [0.045, 0.43],
            [0, 0.485],
        ] as const) {
            put(new BoxGeometry(0.035, 0.035, 0.035), '#f6f1e2', [x + dx, y, z], (globe) => {
                globe.rotation.set(0.6, 0.78, 0);
            });
        }
    }
}

export function addEsplanade(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    [...BOOTHS, INFORMATION].forEach((booth) => addBlockHouse(put, booth));
    put(slopes(0.3, 0.06, 0.3, 0.3), '#8fb5b0', [-10.84, 0.37, -1.45]);
    for (const [x, z] of [
        [-4.6, -2.25],
        [-4.55, -1.05],
    ] as const) {
        put(new BoxGeometry(0.34, 0.07, 0.4), CONCRETE, [x, 0.49, z]);
    }
    addKiosk(pieces);
    addCover(put);
    addChecks(put);
    addSiteWall(put);
    addLamps(put);
}

export const esplanadeFootprints = (): readonly Flat[] => [
    ...[...BOOTHS, INFORMATION].map(({ outline }) => flatOf(outline)),
    circle(KIOSK.x, KIOSK.z, KIOSK.radius + 0.03),
    ...COVER_POSTS.map(([x, z]) => circle(x, z, 0.025)),
    ...CHECK_POSTS.map(([x, z]) => circle(x, z, 0.025)),
    ...CHECK_LANES.map((z) =>
        boxFootprint([CHECKS.x - 0.18, CHECKS.x + 0.18], [z - 0.22, z + 0.22]),
    ),
    ...SITE_WALL.slice(1).map((to, i): Flat => {
        const from = SITE_WALL[i] ?? to;
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const at = { x: from[0], z: from[1], turn: Math.atan2(-dz, dx) };
        const long = Math.hypot(dx, dz);
        return placed(at, [
            [0, -0.03],
            [long, -0.03],
            [long, 0.03],
            [0, 0.03],
        ]);
    }),
    ...LAMPS.map(([x, z]) => circle(x, z, 0.03)),
];
export const esplanadeRoofs = (): readonly Flat[] =>
    [COVER, CHECKS].map(({ x, wide, north, south }) => {
        const [a, b] = [x - wide / 2, x + wide / 2];
        return [a, north, b, north, b, south, a, south];
    });
