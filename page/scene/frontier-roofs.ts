import { BoxGeometry } from 'three';

import type { Put } from './pieces';
import { prism } from './shapes';

// As high as the plain blocks behind the shopfronts.
const ROOF = 0.825;
type Spot = readonly [x: number, z: number];

// Separate weathered roofs over the one block that the Golden Horseshoe and its neighbours share.
const SURFACES: readonly (readonly [colour: string, outline: readonly Spot[]])[] = [
    [
        '#a0937f',
        [
            [-9.5, -32.95],
            [-8.15, -32.95],
            [-7.5, -32.45],
            [-7.5, -31.75],
            [-9.5, -31.75],
        ],
    ],
    [
        '#8d8375',
        [
            [-9.5, -31.65],
            [-7.5, -31.65],
            [-7.5, -30.4],
            [-9.5, -30.4],
        ],
    ],
    [
        '#94897a',
        [
            [-10.38, -32.88],
            [-9.62, -32.88],
            [-9.62, -31.62],
            [-10, -31.62],
            [-10.42, -32.4],
        ],
    ],
    [
        '#a3947d',
        [
            [-11.8, -32.85],
            [-10.8, -32.85],
            [-10.8, -30.95],
            [-11.55, -31.22],
            [-12, -31.22],
            [-12.25, -32.25],
        ],
    ],
    [
        '#8d8375',
        [
            [-10.68, -32.25],
            [-10.15, -31.42],
            [-9.8, -31.4],
            [-9.72, -30.4],
            [-10.62, -30.5],
        ],
    ],
];

export function addFrontierRoofs(put: Put): void {
    for (const [colour, outline] of SURFACES) {
        put(prism(outline, [ROOF - 0.01, ROOF + 0.02]), colour, [0, 0, 0]);
    }
    // Hatches, then the ducts from the kitchens
    for (const [x, z, wide, deep, tall] of [
        [-8.9, -32.2, 0.3, 0.2, 0.06],
        [-8.05, -32.3, 0.2, 0.2, 0.09],
        [-11.4, -32.2, 0.34, 0.2, 0.06],
        [-11.2, -31.5, 0.18, 0.18, 0.1],
        [-8.4, -30.9, 1.1, 0.07, 0.06],
        [-7.88, -31.14, 0.07, 0.42, 0.06],
        [-9.1, -30.9, 0.2, 0.24, 0.11],
        [-10.3, -30.9, 0.3, 0.16, 0.07],
    ] as const) {
        put(new BoxGeometry(wide, tall, deep), '#877e72', [x, ROOF + 0.02 + tall / 2, z]);
    }
}
