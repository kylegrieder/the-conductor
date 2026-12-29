import { BoxGeometry } from 'three';

import type { Pieces, Put } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';

type Spot = readonly [x: number, z: number];
const [PIPE, SAGE, WHITE] = ['#50565a', '#93a68c', '#f1f2ee'];

interface Pipes {
    readonly high: number;
    readonly runs: readonly (readonly Spot[])[];
}

// The drains that cross the roofs of Pirates of the Caribbean and Indiana Jones Adventure.
const PIRATES: Pipes = {
    high: 1.25,
    runs: [
        [
            [-27, -18],
            [-25.3, -17.72],
            [-24.2, -17.25],
        ],
        [
            [-30, -16.75],
            [-26.2, -15.5],
            [-26.5, -15],
            [-24.4, -14.2],
        ],
        [
            [-25.1, -14.5],
            [-24.3, -17.1],
        ],
        [
            [-27.2, -15.85],
            [-26.8, -16.8],
        ],
        [
            [-24.55, -16.2],
            [-23.5, -15.9],
        ],
        [
            [-21.7, -19.7],
            [-18.7, -17.85],
            [-16.95, -20.9],
            [-18, -21.9],
        ],
        [
            [-20.95, -19.2],
            [-20.2, -19.95],
            [-20.8, -20.7],
        ],
    ],
};
const INDIANA: Pipes = {
    high: 3.125,
    runs: [
        [
            [-24.4, -10.9],
            [-24.4, -6.9],
            [-22.3, -9.1],
        ],
        [
            [-24.2, -10.9],
            [-18.7, -5.4],
        ],
        [
            [-26.1, -10.1],
            [-24.4, -10.1],
        ],
    ],
};

const MACHINES: RoofPlan = {
    high: 1.25,
    units: {
        white: [
            [-28.35, -16.65, 0.22, 0.2, 0.1],
            [-28.05, -16.25, 0.2, 0.18, 0.09],
            [-26.95, -17.05, 0.2, 0.2, 0.1],
            [-26.15, -15.25, 0.26, 0.2, 0.1],
            [-25.2, -18, 0.18, 0.18, 0.09],
            [-23.95, -16.35, 0.22, 0.18, 0.1],
            [-18.35, -18.9, 0.24, 0.22, 0.1],
            [-18.15, -19.35, 0.26, 0.22, 0.12],
            [-17.65, -20.35, 0.2, 0.26, 0.1],
            [-17.5, -21.2, 0.26, 0.24, 0.1],
            [-19.7, -19.5, 0.26, 0.2, 0.12],
            [-20.35, -20.5, 0.24, 0.22, 0.1],
            [-19.95, -18.95, 0.2, 0.18, 0.09],
            [-21.15, -18.7, 0.26, 0.2, 0.1],
        ],
        patch: [
            [-26.55, -18.35, 0.2, 0.2, 0.1],
            [-29.45, -16.95, 0.2, 0.16, 0.08],
            [-23.6, -14.75, 0.18, 0.16, 0.1],
            [-26.55, -15.95, 0.2, 0.16, 0.08],
            [-18.85, -18.35, 0.18, 0.16, 0.08],
        ],
    },
};

function addPipes(put: Put, { high, runs }: Pipes): void {
    for (const run of runs) {
        run.slice(1).forEach(([x1, z1], i) => {
            const [x0, z0] = run[i] ?? [x1, z1];
            // Each length ends short of the next, so that their tops never share a plane
            const long = Math.hypot(x1 - x0, z1 - z0) - 0.05;
            const pipe = new BoxGeometry(long, 0.045, 0.045).rotateY(Math.atan2(z0 - z1, x1 - x0));
            put(pipe, PIPE, [(x0 + x1) / 2, high + 0.017, (z0 + z1) / 2]);
        });
    }
}

// Every end and corner of the drains, and the middle of every machine, with the roof's height.
export const HALL_SPOTS: readonly (readonly [high: number, x: number, z: number])[] = [
    ...[PIRATES, INDIANA].flatMap(({ high, runs }) =>
        runs.flat().map(([x, z]) => [high, x, z] as const),
    ),
    ...Object.values(MACHINES.units)
        .flat()
        .map(([x, z]) => [MACHINES.high, x, z] as const),
];

export function addRideHallRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addPipes(put, PIRATES);
    addPipes(put, INDIANA);
    addRoofPlan(put, MACHINES);
    // The duct on the great hall of Pirates of the Caribbean
    pieces.group(-21.95, -18.6, 1, { turn: -0.81 })(
        new BoxGeometry(2.4, 0.14, 0.2),
        '#dfe2dd',
        [0, 1.31, 0],
    );
    // The hoods and the machine house on the roof of Indiana Jones Adventure
    for (const [x, z, wide, deep] of [
        [-22.65, -9.75, 0.86, 0.38],
        [-22.05, -9.75, 0.86, 0.38],
        [-21.53, -10.08, 0.9, 0.36],
    ] as const) {
        const hood = pieces.group(x, z, 1, { turn: -0.8 });
        hood(new BoxGeometry(wide, 0.16, deep), WHITE, [0, 3.19, 0]);
    }
    const house = pieces.group(-21.6, -8.8, 1, { turn: -0.8 });
    house(new BoxGeometry(1.24, 0.2, 0.74), SAGE, [0, 3.21, 0]);
}
