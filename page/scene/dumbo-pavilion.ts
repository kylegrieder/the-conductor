import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import { around, type Pieces } from './pieces';
import { slopes } from './storefronts';

// The circus tents over Dumbo's queue, in an arc north of the ride and down its eastern side.
const TENTS = [
    [-0.6, -51.98, 0.62, 0.95],
    [-0.05, -52.24, 0.52, 0.3],
    [0.42, -52.36, 0.4, 0.15],
    [0.86, -52.42, 0.6, 0],
    [1.3, -52.32, 0.42, -0.2],
    [1.72, -52.14, 0.56, -0.4],
    [2.12, -51.86, 0.54, -0.75],
    [2.3, -51.2, 0.6, -1.4],
    [2.42, -50.6, 0.56, -1.45],
    [2.48, -50.12, 0.42, -1.5],
] as const;
const [CREAM, GOLD] = ['#f2ede0', '#d4af37'];
const CLOTHS = ['#6f9fd0', '#eef0ee', '#8fc4dc', '#dfe8ec'] as const;

export function addDumboPavilion(pieces: Pieces): void {
    TENTS.forEach(([x, z, wide, turn], i) => {
        const put = pieces.group(x, z, 1, { turn });
        const [low, half] = [0.4 + (i % 2) * 0.03, wide / 2 - 0.03];
        put(new BoxGeometry(wide, 0.07, wide), i % 2 ? '#4f7fb8' : '#c8d8e4', [0, low, 0]);
        put(slopes(wide * 1.04, 0.26, wide * 1.04, 0.1), CLOTHS[i % 4] ?? CREAM, [
            0,
            low + 0.165,
            0,
        ]);
        put(new SphereGeometry(0.026, 6, 5), GOLD, [0, low + 0.31, 0]);
        around(4, (angle) => {
            const [sin, cos] = [Math.sin(angle + Math.PI / 4), Math.cos(angle + Math.PI / 4)];
            const reach = half * Math.SQRT2;
            const post = new CylinderGeometry(0.014, 0.014, low, 5);
            put(post, CREAM, [sin * reach, low / 2, cos * reach]);
        });
    });
}

export const pavilionRoofs = (): readonly Flat[] =>
    TENTS.map(([x, z, wide]) => circle(x, z, wide * 0.7));
