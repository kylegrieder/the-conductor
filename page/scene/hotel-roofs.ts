import { CylinderGeometry } from 'three';

import type { Span } from './boxes';
import type { Put } from './pieces';
import { addKerb, addRoofPlan, type RoofPlan } from './roof-units';

const KERB = '#d9d3c6';

// The Fantasy Tower's machines stand in a walled yard, with a smaller yard beside it.
export function addFantasyRoof(put: Put, height: number): void {
    const roof = height + 0.1;
    addKerb(put, KERB, [-1.9, 1.57], [roof - 0.02, roof + 0.2], [-0.91, 0.85], 0.07);
    addKerb(put, KERB, [1.89, 2.94], [roof - 0.02, roof + 0.14], [0.28, 0.98], 0.06);
    addRoofPlan(put, {
        high: roof,
        units: {
            tan: [[0.13, 0.34, 1.77, 0.92, 0.3]],
            white: [
                [0.72, -0.37, 0.6, 0.34, 0.26],
                [-1.52, 0.25, 0.22, 0.45, 0.16],
                [-3.25, 0.25, 0.3, 0.5, 0.12],
            ],
            patch: [
                [2.42, 0.72, 0.5, 0.2, 0.12],
                [3.05, -0.1, 0.18, 0.4, 0.1],
                [2.1, -0.6, 0.25, 0.25, 0.08],
            ],
            dark: [[0, -0.27, 1.1, 0.07, 0.16]],
        },
    });
}

export interface FannedRoof {
    readonly fans: readonly (readonly [x: number, z: number])[];
    readonly units: RoofPlan['units'];
    readonly yard?: { readonly x: Span; readonly z: Span };
    // How far the roof runs from its middle, across and along.
    readonly reach: number;
    readonly half: number;
}

// The northern half of the Pixar Place Hotel.
export const NORTH_ROOF: FannedRoof = {
    fans: [
        ...[-1.93, -1.03, -0.22, 0.6].flatMap((z) => [[-0.24, z] as const, [0.15, z] as const]),
        [-0.24, -2.45],
        [0.15, 1.39],
        [0.15, 2.35],
    ],
    units: {
        dark: [[-0.045, -0.65, 0.05, 3.8, 0.06]],
        white: [[-0.64, 1.6, 0.92, 0.46, 0.22]],
        patch: [[0.72, -2.05, 0.5, 0.5, 0.06]],
    },
    ...{ reach: 1.2, half: 2.7 },
};
export const SOUTH_ROOF: FannedRoof = {
    fans: [
        ...[-1.39, -0.54, 0.31, 1.16].flatMap((z) => [[-0.29, z] as const, [0.1, z] as const]),
        [0.07, 1.73],
    ],
    units: {
        dark: [[-0.73, 0.65, 0.07, 1.25, 0.08]],
    },
    yard: { x: [-1.08, 0.8], z: [-1.62, 1.41] },
    ...{ reach: 1.2, half: 2.3 },
};

export function addPlaceRoof(put: Put, { fans, units, yard }: FannedRoof, high: number): void {
    for (const [x, z] of fans) {
        put(new CylinderGeometry(0.14, 0.15, 0.1, 10), '#efede6', [x, high + 0.045, z]);
    }
    if (yard) addKerb(put, KERB, yard.x, [high - 0.02, high + 0.16], yard.z);
    addRoofPlan(put, { high, units });
}
