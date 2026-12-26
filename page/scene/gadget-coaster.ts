import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { circle, extent, placed, points } from './outline';
import type { Pieces } from './pieces';
import { slopes } from './shapes';

export const GADGET_RED = '#d8382a';
export const GADGET_TRAIN = ['#e8d070', '#4fb05a'] as const;

// How high the track stands at each point the map gives, so that it clears itself where it crosses.
const HEIGHTS = [
    0.8, 0.8, 0.79, 0.78, 0.76, 0.75, 0.72, 0.64, 0.6, 0.52, 0.46, 0.44, 0.44, 0.4, 0.37, 0.3, 0.15,
    0.13, 0.14, 0.2, 0.32, 0.41, 0.45, 0.46, 0.46, 0.46, 0.45, 0.43, 0.36, 0.26, 0.19, 0.16, 0.14,
    0.12, 0.12, 0.13, 0.15, 0.2, 0.78, 0.8,
];

const inToontown = (line: Flat): boolean => {
    const { x0, x1, z0, z1 } = extent(points(line));
    return x0 > -7 && x1 < 0 && z0 > -71 && z1 < -65;
};

export const isGadgetLoop = (line: Flat): boolean =>
    inToontown(line) && line.length === HEIGHTS.length * 2;
// Where its cars are kept, which lies inside a shed.
export const isGadgetSiding = (line: Flat): boolean => inToontown(line) && !isGadgetLoop(line);

export function gadgetCurve(line: Flat): CatmullRomCurve3 {
    const corners = points(line).map(({ x, y }, i) => new Vector3(x, HEIGHTS[i] ?? 0.2, y));
    corners.pop();
    return new CatmullRomCurve3(corners, true, 'centripetal');
}

export const STATION = { x: -4.57, z: -67.89, turn: -0.54 } as const;
const POSTS = [
    [-0.32, -0.5],
    [0.32, -0.5],
    [-0.32, 0.5],
    [0.32, 0.5],
] as const;

// An open shed on brown timber posts, over the straight where riders board.
export function addGadgetStation(pieces: Pieces): void {
    const put = pieces.group(STATION.x, STATION.z, 1, { turn: STATION.turn });
    for (const [x, z] of POSTS) {
        put(new CylinderGeometry(0.035, 0.045, 0.62, 7), '#7a5232', [x, 0.31, z]);
    }
    put(new BoxGeometry(0.8, 0.04, 1.2), '#8a5f3a', [0, 0.62, 0]);
    put(slopes(0.94, 0.26, 1.34, 0.45), '#4e8f5a', [0, 0.77, 0]);
    put(new BoxGeometry(0.4, 0.05, 0.5), '#e8c84a', [0, 0.92, 0]);
}

export const gadgetFootprints = (): readonly Flat[] =>
    POSTS.map((post) => {
        const [x = 0, z = 0] = placed(STATION, [post]);
        return circle(x, z, 0.09);
    });
export const gadgetRoofs = (): readonly Flat[] => [
    placed(STATION, [
        [-0.47, -0.67],
        [0.47, -0.67],
        [0.47, 0.67],
        [-0.47, 0.67],
    ]),
];
