import { BoxGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle, placed, points } from './outline';
import type { Pieces } from './pieces';
import { addSail } from './sails';
import type { Point } from './timber';

export const STATION = { x: -14.05, z: 50.02, turn: -0.12 } as const;
// The western ones stand further in to the north, clear of the queue and under the roof.
const STATION_POSTS = [
    [-0.27, -0.75],
    [-0.37, -0.25],
    [-0.42, 0.25],
    [-0.42, 0.75],
    ...[-0.75, -0.25, 0.25, 0.75].map((z) => [0.42, z] as const),
] as const;

// Its great folded roof by facets, with the height of each corner in metres.
const [LIT, PALE, DARK] = ['#dd4a50', '#f3dcd6', '#b8343e'];
const FACETS: readonly (readonly [colour: string, corners: readonly Point[]])[] = [
    [
        DARK,
        [
            [-14.22, 5, 48.95],
            [-13.72, 5, 49],
            [-14.24, 5.6, 50.62],
            [-14.66, 5.4, 50.5],
        ],
    ],
    [
        LIT,
        [
            [-13.74, 6, 49.02],
            [-12.95, 9.6, 49.3],
            [-13.45, 9.2, 50.98],
            [-14.26, 6, 50.62],
        ],
    ],
    [
        PALE,
        [
            [-13.74, 6, 49.02],
            [-12.52, 14, 48.05],
            [-12.95, 9.6, 49.3],
        ],
    ],
    [
        DARK,
        [
            [-12.52, 14, 48.05],
            [-12.24, 6.6, 49.55],
            [-12.95, 9.6, 49.3],
        ],
    ],
    [
        DARK,
        [
            [-12.95, 9.6, 49.3],
            [-12.24, 6.6, 49.55],
            [-12.85, 6.2, 51.28],
            [-13.45, 9.2, 50.98],
        ],
    ],
    [
        LIT,
        [
            [-14.95, 7.2, 50.55],
            [-14.5, 7.6, 50.62],
            [-14.4, 7.2, 50.95],
            [-13.62, 8, 51],
            [-13.5, 6.8, 51.65],
            [-15.08, 6.8, 51.12],
        ],
    ],
];
const STATION_METRE = 0.125;
const middle = (rim: readonly Point[], axis: 0 | 1 | 2) =>
    rim.reduce((sum, corner) => sum + corner[axis], 0) / rim.length;
const SAILS = FACETS.map(([colour, corners]) => {
    const rim = corners.map(([x, y, z]): Point => [x, y * STATION_METRE, z]);
    const top: Point = [middle(rim, 0), middle(rim, 1), middle(rim, 2)];
    return { colour, rim, top, posts: [] };
});

// Keeps the corners of a post below a roof that slopes across it.
const SLOPE = 0.012;

// How high the lowest facet over a point hangs there.
function roofOver(x: number, z: number): number {
    const heights = SAILS.flatMap(({ rim, top }) =>
        rim.flatMap((a, i) => {
            const b = rim[(i + 1) % rim.length] ?? a;
            const [ax, az, bx, bz] = [a[0] - top[0], a[2] - top[2], b[0] - top[0], b[2] - top[2]];
            const whole = ax * bz - bx * az;
            const toA = ((x - top[0]) * bz - bx * (z - top[2])) / whole;
            const toB = (ax * (z - top[2]) - (x - top[0]) * az) / whole;
            const over = toA >= 0 && toB >= 0 && toA + toB <= 1;
            return over ? [top[1] + toA * (a[1] - top[1]) + toB * (b[1] - top[1])] : [];
        }),
    );
    return Math.min(...heights);
}
// What holds up its outer corners.
const EAVES = [
    [-12.3, 0.82, 49.58],
    [-12.84, 0.77, 51.22],
    [-12.53, 1.73, 48.09],
    [-15.02, 0.85, 51.08],
] as const;

// The station where riders board, under red planes that rise to a point over the way in.
export function addStation(pieces: Pieces): void {
    const put = pieces.group(STATION.x, STATION.z, 1, { turn: STATION.turn });
    for (const [x, z] of STATION_POSTS) {
        const [at] = points(placed(STATION, [[x, z]]));
        const tall = roofOver(at?.x ?? 0, at?.y ?? 0) - SLOPE;
        put(new BoxGeometry(0.035, tall, 0.035), '#5a5e66', [x, tall / 2, z]);
    }
    // The painted wall behind the platform
    for (const [i, colour] of ['#2f6fae', '#e8b428', '#c4202e', '#2f6fae'].entries()) {
        put(new BoxGeometry(0.02, 0.3, 0.36), colour, [0.47, 0.3, -0.54 + i * 0.36]);
    }
    const whole = pieces.group(0, 0);
    for (const sail of SAILS) addSail(whole, sail);
    for (const [x, y, z] of EAVES) {
        whole(new BoxGeometry(0.035, y, 0.035), '#5a5e66', [x, y / 2, z]);
    }
}

export const stationFootprints = (): readonly Flat[] => [
    ...STATION_POSTS.map((post) => {
        const [x = 0, z = 0] = placed(STATION, [post]);
        return circle(x, z, 0.08);
    }),
    ...EAVES.map(([x, , z]) => circle(x, z, 0.05)),
];

export const stationRoofs = (): readonly Flat[] =>
    FACETS.map(([, corners]) => corners.flatMap(([x, , z]) => [x, z]));
