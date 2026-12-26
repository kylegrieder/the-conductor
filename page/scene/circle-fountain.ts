import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import { around, type Pieces } from './pieces';

// The pool in the middle of Carthay Circle.
export const POOL = { x: -2.04, z: 16.22, radius: 0.42 } as const;
export const ISLAND = 0.92;

const [STONE, WATER, FRAME] = ['#d9cdb2', '#4fb9bd', '#2c3a34'];
const [PANE, PANE_LIT] = ['#4f9a78', '#74b894'];

// A green glass pylon in a round pool, on a kerbed island.
export function addCircleFountain(pieces: Pieces): void {
    const { x, z, radius } = POOL;
    const put = pieces.group(x, z);
    const ring = (size: number, thick: number) =>
        new TorusGeometry(size, thick, 5, 32).rotateX(Math.PI / 2);
    put(ring(ISLAND, 0.018), STONE, [0, 0.008, 0]);
    put(new CylinderGeometry(radius, radius + 0.02, 0.075, 28, 1, true), STONE, [0, 0.0375, 0]);
    put(ring(radius, 0.022), '#e6dcc4', [0, 0.078, 0]);
    put(new CylinderGeometry(radius - 0.01, radius - 0.01, 0.006, 28), WATER, [0, 0.055, 0]);
    put(new CylinderGeometry(0.14, 0.16, 0.12, 8), '#c98f5a', [0, 0.06, 0]);
    const [half, top] = [0.062, 0.98];
    for (const [sx, sz] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
    ] as const) {
        put(new BoxGeometry(0.022, top - 0.1, 0.022), FRAME, [
            sx * half,
            (top + 0.1) / 2,
            sz * half,
        ]);
    }
    const rows = 7;
    for (let i = 0; i < rows; i++) {
        const tall = (top - 0.14) / rows;
        const y = 0.13 + (i + 0.5) * tall;
        const colour = i % 2 ? PANE_LIT : PANE;
        put(new BoxGeometry(half * 2, tall * 0.9, half * 2), colour, [0, y, 0]);
        put(new BoxGeometry(half * 2 + 0.03, 0.012, half * 2 + 0.03), FRAME, [0, y + tall / 2, 0]);
    }
    put(new BoxGeometry(half * 2 + 0.05, 0.03, half * 2 + 0.05), FRAME, [0, top, 0]);
    put(new ConeGeometry(0.018, 0.13, 5), '#e9f4f4', [0, top + 0.075, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.29, 0.1, Math.cos(angle) * 0.29] as const;
        put(new ConeGeometry(0.014, 0.1, 5), '#e9f4f4', at);
    });
}

export const fountainFootprints = (): readonly Flat[] => [
    circle(POOL.x, POOL.z, POOL.radius + 0.05),
];
