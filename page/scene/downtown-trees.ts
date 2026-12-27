import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import type { Spot } from './downtown-fronts';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addTimber, type Point } from './timber';

// The great figs of the promenade, their limbs wrapped in lights and their crowns hung with more.
export const FIGS: readonly Spot[] = [
    [-46.7, 3.4],
    [-41.4, -0.95],
    [-25, 2.7],
    [-23.3, 0.3],
    [-20.9, 0.5],
    [-18.4, 2.7],
];
const CROWN = 0.72;
// The upper corners of an icosahedron as wide as a clump of leaves.
const CORNERS: readonly Point[] = [
    [0, 0.1735, 0.2807],
    [0, 0.1735, -0.2807],
    [0.1735, 0.2807, 0],
    [-0.1735, 0.2807, 0],
];

const mix = (a: Point, b: Point, share: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share,
    a[2] + (b[2] - a[2]) * share,
];

function addFig(put: Put, seed: number): void {
    const [BARK, LEAF, BULB] = ['#a08a72', '#3f5c2c', '#f0a052'];
    const bulb = (at: Point) => put(new OctahedronGeometry(0.014), BULB, at, undefined, WALL.neon);
    put(new CylinderGeometry(0.06, 0.09, 0.34, 7), BARK, [0, 0.17, 0]);
    around(6, (angle, i) => {
        const turn = angle + seed;
        const reach = 0.34 + (i % 2) * 0.1;
        const [foot, tip]: readonly [Point, Point] = [
            [0, 0.28, 0],
            [Math.sin(turn) * reach, 1.02, Math.cos(turn) * reach],
        ];
        addTimber(put, BARK, foot, tip, 0.035);
        for (const share of [0.2, 0.42, 0.64, 0.86]) {
            const [x, y, z] = mix(foot, tip, share);
            const side = share * 20 + i;
            bulb([x + Math.sin(side) * 0.022, y, z + Math.cos(side) * 0.022]);
        }
    });
    around(6, (angle, i) => {
        const turn = angle + seed + 0.3;
        const at = [Math.sin(turn) * 0.38, 1.16 + (i % 2) * 0.07, Math.cos(turn) * 0.38] as const;
        const clump = new IcosahedronGeometry(0.33);
        put(clump, i % 2 ? '#48682f' : LEAF, at, (leaf) => leaf.scale.set(1, 0.8, 1));
    });
    put(new IcosahedronGeometry(0.45, 1), LEAF, [0, 1.34, 0], (leaf) => leaf.scale.set(1, 0.7, 1));
    // Lights on the clumps' upper corners, for whoever looks down on them
    around(6, (angle, i) => {
        const turn = angle + seed + 0.3;
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        for (const [x, y, z] of CORNERS) {
            if (x * sin + z * cos < 0.05) continue;
            bulb([sin * 0.38 + x, 1.16 + (i % 2) * 0.07 + y * 0.8, cos * 0.38 + z]);
        }
    });
    // Strands that hang from the rim of the crown
    around(12, (angle, i) => {
        const [sin, cos] = [Math.sin(angle + seed), Math.cos(angle + seed)];
        const long = 0.16 + (i % 3) * 0.06;
        const [x, z] = [sin * 0.56, cos * 0.56];
        put(new BoxGeometry(0.004, long + 0.1, 0.004), BARK, [x, 1.1 - long / 2, z]);
        for (let drop = 0; drop <= long; drop += 0.09) bulb([x, 1.06 - drop, z]);
    });
}

export function addDowntownTrees(pieces: Pieces): void {
    FIGS.forEach(([x, z], i) => addFig(pieces.group(x, z), i * 0.7));
}

export const figFootprints = (): readonly Flat[] => FIGS.map(([x, z]) => circle(x, z, 0.12));
export const figCovers = (): readonly Flat[] => FIGS.map(([x, z]) => circle(x, z, CROWN));
