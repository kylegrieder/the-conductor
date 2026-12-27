import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { addFence, addTimber, spaced, type Line, type Point } from './timber';
import { addUmbrella } from './umbrellas';

type Spot = readonly [x: number, z: number];

// The middle of the street, from the edge of the vineyard to the courthouse.
export const ROUTE_66: readonly [Spot, Spot] = [
    [-4.7, 29.6],
    [5.02, 41.42],
];
export const ROUTE_WIDTH = 0.94;
// The asphalt road from the street to the entrance arch.
export const ARCH_ROAD: readonly Spot[] = [
    [2.55, 39.65],
    [0.35, 41.55],
    [-0.75, 42.16],
    [-1.55, 42.32],
    [-3.65, 42.04],
    [-5.6, 42.36],
    [-6.35, 42.2],
    [-7.3, 41.4],
];

const [[X0, Z0], [X1, Z1]] = ROUTE_66;
const LENGTH = Math.hypot(X1 - X0, Z1 - Z0);
const AHEAD: Spot = [(X1 - X0) / LENGTH, (Z1 - Z0) / LENGTH];

export const besideStreet = (along: number, out: number): Spot => [
    X0 + AHEAD[0] * along + AHEAD[1] * out,
    Z0 + AHEAD[1] * along - AHEAD[0] * out,
];

const KERBSIDE = ROUTE_WIDTH / 2 + 0.1;
// How far along the street its poles stand, on the side of the cones and then of the café.
const EAST_POLES = [1.2, 2.9, 6.3, 7.8, 9.2, 10.6].map((along) => besideStreet(along, KERBSIDE));
const WEST_POLES = [2.1, 4.1, 5.9, 8.1, 9.95, 13.2].map((along) => besideStreet(along, -KERBSIDE));
const TALL = 1;
const WOOD = '#7a5236';

function addPole(put: Put, [x, z]: Spot, towards: 1 | -1): void {
    put(new CylinderGeometry(0.016, 0.024, TALL, 6), WOOD, [x, TALL / 2, z]);
    const arm = (reach: number, y: number): Point => [
        x + AHEAD[1] * reach,
        y,
        z - AHEAD[0] * reach,
    ];
    addTimber(put, WOOD, arm(-0.13, TALL - 0.08), arm(0.13, TALL - 0.08), 0.022);
    // A grey lamp on a bent arm over the street
    const [near, far] = [arm(0, 0.68), arm(-towards * 0.2, 0.76)];
    addTimber(put, '#8b9096', near, far, 0.014);
    put(new SphereGeometry(0.035, 6, 5), '#f4efdc', [far[0], far[1] - 0.05, far[2]]);
    put(new CylinderGeometry(0.018, 0.04, 0.03, 6), '#8b9096', [far[0], far[1] - 0.015, far[2]]);
}

// Wires that sag between one pole and the next.
function addWires(put: Put, poles: readonly Spot[]): void {
    poles.slice(1).forEach((to, i) => {
        const from = poles[i] ?? to;
        for (const out of [-0.11, 0.11]) {
            const at = (share: number): Point => [
                from[0] + (to[0] - from[0]) * share + AHEAD[1] * out,
                TALL - 0.06 - 0.34 * share * (1 - share),
                from[1] + (to[1] - from[1]) * share - AHEAD[0] * out,
            ];
            [0, 1, 2, 3].forEach((k) => {
                addTimber(put, '#26241f', at(k / 4), at((k + 1) / 4), 0.007);
            });
        }
    });
}

// The guard rail along the southern side of the road to the arch.
const RAIL: Line = [
    [-5.25, 0, 42.78],
    [-4.5, 0, 42.6],
    [-3.6, 0, 42.42],
    [-2.6, 0, 42.6],
    [-1.6, 0, 42.8],
];
// The split-rail fence between the walk and the race road.
const SPLIT_RAIL: Line = [
    [-1.35, 0, 43.72],
    [-0.3, 0, 44.02],
    [0.8, 0, 44.3],
    [1.55, 0, 44.52],
];

const addGuardRail = (put: Put): void => {
    for (const [x, , z] of spaced(RAIL, 0.3)) {
        put(new BoxGeometry(0.035, 0.09, 0.035), '#8a6a4c', [x, 0.045, z]);
    }
    RAIL.slice(1).forEach((to, i) => {
        const [x, , z] = RAIL[i] ?? to;
        addTimber(put, '#a9b0b4', [x, 0.085, z], [to[0], 0.085, to[2]], 0.018, 0.045);
    });
};

// Small red boards on posts beside the race road, left blank.
const ROADSIDE: readonly Spot[] = [
    [-4.9, 42.98],
    [-3.55, 43.05],
    [-2.4, 43.28],
];
const BILLBOARD = { x: -3.62, z: 29.98, turn: -2.45 } as const;

function addSigns(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z] of ROADSIDE) {
        put(new BoxGeometry(0.02, 0.16, 0.02), '#e8e2d2', [x, 0.08, z]);
        put(new BoxGeometry(0.2, 0.07, 0.02), '#b3342c', [x, 0.17, z]);
    }
    const { x, z, turn } = BILLBOARD;
    const board = pieces.group(x, z, 1, { turn });
    board(new BoxGeometry(0.62, 0.28, 0.03), '#6f9fc0', [0, 0.26, 0]);
    board(new BoxGeometry(0.62, 0.09, 0.034), '#c98a4e', [0, 0.17, 0]);
    board(new BoxGeometry(0.42, 0.07, 0.036), '#efc84a', [0, 0.33, 0]);
    for (const side of [-0.24, 0.24]) {
        board(new BoxGeometry(0.035, 0.3, 0.03), WOOD, [side, 0.15, -0.03]);
    }
}

// Tall cacti with raised arms, as x, z and height.
const CACTI: readonly (readonly [number, number, number])[] = [
    [-4.35, 43.98, 0.42],
    [-3.3, 45.35, 0.5],
    [-2.35, 45.45, 0.38],
    [-0.95, 45.4, 0.5],
    [0.15, 45.95, 0.4],
    [-5.15, 45.75, 0.4],
    [1.3, 44.75, 0.34],
    [-2, 43.75, 0.36],
    [5.2, 45.35, 0.42],
    [5.5, 49.35, 0.4],
    [7.2, 46.65, 0.36],
    [3.05, 50.2, 0.44],
    [3.9, 50.5, 0.4],
    [7.35, 50.0, 0.5],
];

function addCactus(put: Put, [x, z, high]: (typeof CACTI)[number]): void {
    const green = '#6f8a5a';
    put(new CylinderGeometry(0.022, 0.026, high, 6), green, [x, high / 2, z]);
    for (const [side, from] of [
        [1, 0.42],
        [-1, 0.56],
    ] as const) {
        const out = x + side * 0.07;
        addTimber(put, green, [x, high * from, z], [out, high * from, z], 0.026);
        addTimber(put, green, [out, high * from - 0.012, z], [out, high * (from + 0.3), z], 0.028);
    }
}

// The white parasols of Fillmore's garden.
const PARASOLS: readonly Spot[] = [
    [-4.68, 31.6],
    [-4.92, 31.98],
    [-4.34, 31.98],
    [-5.1, 32.28],
    [-4.1, 32.22],
];

export function addRoute66(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    EAST_POLES.forEach((at) => addPole(put, at, 1));
    WEST_POLES.forEach((at) => addPole(put, at, -1));
    addWires(put, EAST_POLES);
    addWires(put, WEST_POLES);
    addGuardRail(put);
    addFence(put, SPLIT_RAIL, {
        colour: '#7a5a40',
        height: 0.11,
        bars: 2,
        gap: 0.26,
        thick: 0.018,
    });
    addSigns(pieces);
    CACTI.forEach((cactus) => addCactus(put, cactus));
    PARASOLS.forEach(([x, z]) => addUmbrella(put, x, z, '#f1efe8', 0.14));
}

const alongLine = (line: Line, half: number): readonly Flat[] =>
    line.slice(1).map((to, i) => {
        const [ax, , az] = line[i] ?? to;
        const [bx, , bz] = to;
        const length = Math.hypot(bx - ax, bz - az);
        const [sx, sz] = [((bz - az) / length) * half, ((ax - bx) / length) * half];
        return [ax + sx, az + sz, bx + sx, bz + sz, bx - sx, bz - sz, ax - sx, az - sz];
    });

export function route66Footprints(): readonly Flat[] {
    const board = [-0.3, 0, 0.3].map((step): Spot => [
        BILLBOARD.x + Math.cos(BILLBOARD.turn) * step,
        BILLBOARD.z - Math.sin(BILLBOARD.turn) * step,
    ]);
    return [
        ...[...EAST_POLES, ...WEST_POLES].map(([x, z]) => circle(x, z, 0.035)),
        ...alongLine(RAIL, 0.04),
        ...alongLine(SPLIT_RAIL, 0.04),
        ...ROADSIDE.map(([x, z]) => circle(x, z, 0.11)),
        ...board.map(([x, z]) => circle(x, z, 0.12)),
        ...CACTI.map(([x, z]) => circle(x, z, 0.1)),
        ...PARASOLS.map(([x, z]) => circle(x, z, 0.09)),
    ];
}
