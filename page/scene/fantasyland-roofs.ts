import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Pieces } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';
import { slopes } from './storefronts';

// The drawn height of the two great halls, which hide the village's rides.
const HIGH = 0.825;

// What the aerial photograph shows on them: weathered grey-green in the west, white in the east.
const HALLS: readonly RoofPlan[] = [
    {
        high: HIGH,
        turn: 0.82,
        units: {
            sage: [[-3, -45.2, 2.9, 3.3, 0.02]],
            white: [
                [-3.62, -45.75, 0.66, 0.28, 0.12],
                [-3.12, -43.9, 0.34, 0.34, 0.1],
            ],
            dark: [
                [-2.45, -44.85, 0.3, 0.2, 0.07],
                [-1.75, -44.7, 0.36, 0.1, 0.06],
                [-3.2, -44.55, 0.1, 0.9, 0.05],
            ],
            plant: [
                [-4.3, -45.3, 0.3, 0.3, 0.1],
                [-2.2, -43.5, 0.5, 0.22, 0.1],
                [-2.9, -46.6, 0.24, 0.24, 0.08],
            ],
        },
    },
    {
        high: HIGH,
        turn: 0.62,
        units: {
            glass: [[3.35, -46.75, 0.5, 0.26, 0.05]],
            plant: [
                [3.55, -45.1, 0.42, 0.36, 0.12],
                [2.75, -44.25, 0.3, 0.3, 0.1],
                [4.6, -43.9, 0.9, 0.08, 0.05],
                [4.35, -43.55, 0.9, 0.08, 0.05],
            ],
            dark: [
                [4.55, -44.95, 0.5, 0.1, 0.05],
                [3.3, -43.4, 0.56, 0.24, 0.07],
            ],
            patch: [
                [4.3, -45.85, 1.3, 0.06, 0.04],
                [3, -45.75, 0.06, 1, 0.04],
            ],
        },
    },
];

// The green awnings over the queue on the north side of the Matterhorn.
const AWNINGS = [
    [10.15, -48.02, 1, 0.34, 0.2],
    [11.05, -48.42, 0.42, 0.42, 0],
    [12.0, -48.02, 1.1, 0.34, -0.2],
] as const;

export const awningFootprints = (): readonly Flat[] =>
    AWNINGS.map(([x, z, wide]) => circle(x, z, wide * 0.55));

export function addFantasylandRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    HALLS.forEach((hall) => addRoofPlan(put, hall));
    for (const [x, z, wide, deep, turn] of AWNINGS) {
        const awning = pieces.group(x, z, 1, { turn });
        awning(slopes(wide, 0.15, deep, 0.35), '#8fc09a', [0, 0.46, 0]);
        for (const side of [-1, 1])
            for (const front of [-1, 1]) {
                const post = new CylinderGeometry(0.014, 0.014, 0.4, 5);
                awning(post, '#6a4a3a', [side * (wide / 2 - 0.05), 0.2, front * (deep / 2 - 0.05)]);
            }
    }
}
