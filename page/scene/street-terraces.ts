import type { Put } from './pieces';
import { addUmbrella } from './umbrellas';

type Spot = readonly [x: number, z: number];

const [RED, WHITE] = ['#c5282f', '#faf7ef'];

// The parasols of Main Street and the hub by their colour, where the aerial photograph shows them.
const PARASOLS: readonly (readonly [colour: string, size: number, spots: readonly Spot[]])[] = [
    [
        '#7fc0a6',
        0.13,
        [
            [-0.3, -34.88],
            [-0.96, -34.36],
            [-1.36, -33.86],
            [1.82, -34.2],
            [2.08, -33.88],
            [-1.36, -32.7],
            [-0.9, -32.04],
            [-0.72, -31.72],
            [2.08, -32.7],
            [1.84, -32.4],
            [1.28, -31.8],
        ],
    ],
    [RED, 0.13, [[-0.5, -31.84]]],
    [
        '#2f6fc0',
        0.12,
        [
            [1.25, -29.85],
            [1.4, -30.08],
            [1.75, -30.3],
            [-0.55, -29.6],
            [-0.55, -29.2],
            [1.2, -28.75],
        ],
    ],
    // The Plaza Inn
    [
        '#e9a0a4',
        0.15,
        [
            [3.94, -30.47],
            [3.9, -30.15],
            [4.42, -30.62],
            [4.4, -30.95],
            [4.86, -31.1],
            [4.92, -30.8],
            [5.35, -31.25],
            [5.42, -30.86],
            [5.76, -31.25],
            [5.82, -30.9],
            [3.65, -29.58],
            [3.62, -29.92],
            [3.06, -29],
            [3, -28.6],
            [3.3, -28.78],
            [3.68, -28.34],
            [3.36, -28.05],
            [4.02, -28.24],
        ],
    ],
    // The Jolly Holiday Bakery Café
    [
        '#efe3c0',
        0.15,
        [
            [-3.35, -30.06],
            [-3.06, -29.88],
            [-3.44, -29.72],
            [-2.9, -29.55],
            [-3.2, -29.36],
            [-3.1, -29],
            [-2.24, -28.92],
            [-2.6, -28.55],
            [-2.24, -28.4],
            [-1.96, -28.64],
            [-1.74, -28.35],
            [-1.6, -28.05],
            [-1.5, -27.68],
        ],
    ],
    // The ways beside Main Street, and Refreshment Corner
    [
        '#e5803a',
        0.14,
        [
            [1.32, -20.72],
            [1.66, -20.86],
            [2, -20.9],
        ],
    ],
    [
        RED,
        0.14,
        [
            [-1.5, -21],
            [-0.82, -21],
            [-1.7, -26.5],
            [-1.02, -26.5],
            [-1.36, -26.16],
            [-0.68, -26.16],
        ],
    ],
    [
        WHITE,
        0.14,
        [
            [-1.16, -21],
            [-1.36, -26.5],
            [-0.68, -26.5],
            [-1.7, -26.16],
            [-1.02, -26.16],
        ],
    ],
];

export const TERRACE_SPOTS = PARASOLS.flatMap(([, size, spots]) =>
    spots.map(([x, z]) => ({ x, z, size })),
);

export function addTerraces(put: Put): void {
    for (const [colour, size, spots] of PARASOLS)
        spots.forEach(([x, z]) => addUmbrella(put, x, z, colour, size));
}
