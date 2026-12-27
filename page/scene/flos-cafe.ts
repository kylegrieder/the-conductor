import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { circle } from './outline';
import { addNeon } from './neon';
import { around, type Pieces, type Put } from './pieces';
import { band } from './shapes';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];

const [CREAM, TEAL, PINK] = ['#e9dca8', '#3f8f8a', '#e2688f'];
const [GREY, SILVER, DISC] = ['#a9aba6', '#b9bdbd', '#d5d6d2'];
const [TUBE, AMBER] = ['#2fe6d6', '#ffc46a'];
const DRUM = { x: -0.16, z: 39.95, turn: 2.263 } as const;

const WINGS: readonly Block[] = [
    // The dining hall along the street
    {
        outline: [
            [-2.2, 38],
            [-0.5, 36.65],
            [-0.3, 36.63],
            [0.43, 37.6],
            [-0.95, 38.8],
            [-1.6, 38.45],
        ],
        high: 0.62,
        wall: '#d9d2bc',
        roof: '#b4b6b2',
        windows: WALL.ribbon,
        rim: '#c9cac6',
    },
    {
        outline: [
            [-3.65, 38.65],
            [-2.8, 37.98],
            [-1.95, 38.62],
            [-0.95, 38.85],
            [-0.5, 40.9],
            [-2.8, 40.62],
            [-4.35, 40.55],
            [-4.35, 39.75],
            [-3.4, 38.95],
        ],
        high: 0.5,
        wall: '#cfc9b6',
        roof: GREY,
        rim: '#c4c5c1',
    },
    {
        outline: [
            [-3.65, 39.45],
            [-2.6, 38.6],
            [-1.8, 39.55],
            [-2.45, 40.15],
            [-3.15, 40.12],
        ],
        from: 0.5,
        high: 0.66,
        wall: '#8f938f',
        roof: '#5d625f',
        rim: '#85908b',
    },
    // The square hall with a white spine along its roof
    {
        outline: [
            [-2.28, 40.35],
            [-1.12, 40.42],
            [-1.22, 41.52],
            [-2.36, 41.44],
        ],
        high: 0.66,
        wall: '#e6dcc0',
        roof: '#a3a5a0',
        windows: WALL.ribbon,
        rim: '#8fc4c4',
    },
    {
        outline: [
            [-1.15, 40.8],
            [-0.5, 40.85],
            [-0.55, 41.15],
            [-1.2, 41.18],
        ],
        high: 0.42,
        wall: '#cfc9b6',
        roof: GREY,
    },
    // The covered terrace that looks out over the racers' road
    {
        outline: [
            [-4.35, 40.68],
            [-2.8, 40.8],
            [-2.8, 41.16],
            [-4.35, 40.98],
        ],
        high: 0.38,
        wall: '#8fb0ac',
        roof: '#97a09d',
        windows: WALL.ribbon,
    },
];

// The round front, whose flat roof spreads far beyond its fluted wall.
function addDrum(pieces: Pieces): void {
    const { x, z, turn } = DRUM;
    const put = pieces.group(x, z, 1, { turn });
    put(new CylinderGeometry(0.72, 0.72, 0.3, 28, 1, true), '#4d6f70', [0, 0.15, 0]);
    put(new CylinderGeometry(0.76, 0.76, 0.1, 28), TEAL, [0, 0.35, 0]);
    put(new CylinderGeometry(0.7, 0.7, 0.04, 28), SILVER, [0, 0.42, 0]);
    put(new CylinderGeometry(0.64, 0.64, 0.26, 28, 1, true), CREAM, [0, 0.56, 0]);
    around(28, (angle) => {
        const at = [Math.sin(angle) * 0.645, 0.56, Math.cos(angle) * 0.645] as const;
        put(new BoxGeometry(0.035, 0.26, 0.03), '#d3c184', at, (rib) => {
            rib.rotation.y = angle;
        });
    });
    put(new CylinderGeometry(0.84, 0.78, 0.05, 32), SILVER, [0, 0.71, 0]);
    put(new CylinderGeometry(0.18, 0.82, 0.07, 32), DISC, [0, 0.77, 0]);
    around(16, (angle) => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        addTimber(
            put,
            '#f0f0ec',
            [sin * 0.2, 0.812, cos * 0.2],
            [sin * 0.8, 0.746, cos * 0.8],
            0.018,
        );
    });
    put(new CylinderGeometry(0.17, 0.19, 0.03, 14), '#b9bab4', [0, 0.82, 0]);
    for (const [radius, y, colour] of [
        [0.845, 0.72, TUBE],
        [0.765, 0.4, '#2f7bff'],
        [0.66, 0.45, AMBER],
    ] as const) {
        const hoop = new TorusGeometry(radius, 0.011, 4, 32).rotateX(Math.PI / 2);
        put(hoop, colour, [0, y, 0], undefined, WALL.neon);
    }
    put(new BoxGeometry(0.34, 0.24, 0.05), '#2c3436', [0, 0.12, 0.71]);
    addSign(put);
}

// A tall pink V behind a round 8, between two turquoise boards.
function addSign(put: Put): void {
    for (const side of [-1, 1]) {
        addTimber(put, PINK, [side * 0.01, 0.4, 0.86], [side * 0.17, 1.26, 0.88], 0.05, 0.035);
        const stroke = [
            [side * 0.01, 0.46, 0.89],
            [side * 0.15, 1.18, 0.91],
        ] as const;
        addNeon(put, '#ff3f8a', stroke, 0.02);
        put(new BoxGeometry(0.34, 0.1, 0.03), '#39a99f', [side * 0.42, 0.93, 0.62]);
        const script = new BoxGeometry(0.24, 0.025, 0.035);
        put(script, '#c9fff4', [side * 0.42, 0.93, 0.62], undefined, WALL.neon);
        addTimber(put, SILVER, [side * 0.42, 0.74, 0.6], [side * 0.42, 0.9, 0.6], 0.02);
    }
    for (const [y, radius] of [
        [1.02, 0.07],
        [1.17, 0.06],
    ] as const) {
        put(new TorusGeometry(radius, 0.022, 5, 12), PINK, [0, y, 0.93], undefined, WALL.neon);
    }
    addTimber(put, SILVER, [0, 0.74, 0.7], [0, 1.05, 0.88], 0.025);
}

// The two long roofs over the petrol pumps, each from its outer end to the café.
const CANOPIES = [
    { from: [1.18, 37.98], to: [0.02, 38.96] },
    { from: [2.08, 39.08], to: [0.94, 40.02] },
] as const satisfies readonly { readonly from: Spot; readonly to: Spot }[];
const HALF = 0.23;
const POSTS = [0.16, 0.5, 0.84];

function postsOf({ from, to }: (typeof CANOPIES)[number]): readonly Spot[] {
    return POSTS.map((share) => [
        from[0] + (to[0] - from[0]) * share,
        from[1] + (to[1] - from[1]) * share,
    ]);
}

function edgesOf({ from, to }: (typeof CANOPIES)[number], half: number) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    const [sx, sz] = [(dz / length) * half, (-dx / length) * half];
    return [from, to].map(([x, z]) => [
        [x + sx, z + sz],
        [x - sx, z - sz],
    ]) as readonly (readonly [Spot, Spot])[];
}

function addCanopy(put: Put, canopy: (typeof CANOPIES)[number]): void {
    const ends = edgesOf(canopy, HALF);
    // Both edges tilt up from a valley down the middle
    const line = (side: 0 | 1, y: number) =>
        ends.map((end) => [end[side][0], y, end[side][1]] as const);
    const middle = (y: number) => [canopy.from, canopy.to].map(([x, z]) => [x, y, z] as const);
    for (const side of [0, 1] as const) {
        put(band(line(side, 0.58), middle(0.52)), '#3a3f46', [0, 0, 0]);
        put(band(line(side, 0.53), middle(0.47)), '#c9cbc6', [0, 0, 0]);
        put(band(line(side, 0.6), line(side, 0.52)), '#58aaa4', [0, 0, 0]);
        addNeon(put, TUBE, line(side, 0.606), 0.018);
        // The ribs of the roof, and a thin line of light along its edge
        const [a, b] = line(side, 0.565).map(([x, y, z], i) => {
            const [mx, mz] = i ? canopy.to : canopy.from;
            return [x + (mx - x) * 0.4, y - 0.012, z + (mz - z) * 0.4] as const;
        });
        if (a && b) addTimber(put, '#6b717a', a, b, 0.018);
    }
    ends.forEach(([a, b], i) => {
        const [x, z] = i ? canopy.to : canopy.from;
        addTimber(put, '#58aaa4', [a[0], 0.56, a[1]], [x, 0.5, z], 0.05, 0.07);
        addTimber(put, '#58aaa4', [x, 0.5, z], [b[0], 0.56, b[1]], 0.05, 0.07);
    });
    for (const [x, z] of postsOf(canopy)) {
        put(new CylinderGeometry(0.13, 0.035, 0.12, 9), SILVER, [x, 0.42, z]);
        put(new CylinderGeometry(0.035, 0.07, 0.4, 7), '#6c7276', [x, 0.2, z]);
        put(new CylinderGeometry(0.1, 0.1, 0.05, 9), TEAL, [x, 0.025, z]);
        put(new CylinderGeometry(0.022, 0.03, 0.16, 6), '#efe9da', [x, 0.6, z]);
        put(new ConeGeometry(0.03, 0.08, 5), '#d98a3a', [x, 0.72, z]);
    }
}

export function addFlosCafe(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    WINGS.forEach((wing) => addBlockHouse(put, wing));
    addTimber(put, '#f1f1ee', [-1.68, 0.76, 40.28], [-1.78, 0.76, 41.4], 0.13, 0.14);
    const spine = [
        [-1.68, 0.84, 40.28],
        [-1.78, 0.84, 41.4],
    ] as const;
    addNeon(put, '#ff3f8a', spine, 0.03);
    // Along the eaves of the dining hall, on the side of the street
    const eaves = [
        [-0.5, 0.625, 36.63],
        [-0.29, 0.625, 36.61],
        [0.45, 0.625, 37.6],
    ] as const;
    addNeon(put, TUBE, eaves, 0.02);
    addDrum(pieces);
    CANOPIES.forEach((canopy) => addCanopy(put, canopy));
}

export const flosFootprints = (): readonly Flat[] => [
    ...WINGS.map(({ outline }) => flatOf(outline)),
    circle(DRUM.x, DRUM.z, 0.8),
    ...CANOPIES.flatMap(postsOf).map(([x, z]) => circle(x, z, 0.12)),
];

export const flosRoofs = (): readonly Flat[] =>
    CANOPIES.map((canopy) => {
        const [[a, b] = [], [d, c] = []] = edgesOf(canopy, HALF + 0.05);
        return [a, b, c, d].flatMap((corner) => corner ?? []);
    });
