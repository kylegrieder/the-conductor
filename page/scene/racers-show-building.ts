import { BoxGeometry } from 'three';

import type { Put } from './pieces';

// The top of the mapped show building, in its drawn height.
const ROOF = 2.5;
const PANELS: readonly (readonly [x: number, z: number, wide: number, deep: number])[] = [
    [-3.35, 53.2, 1.15, 2.1],
    [-2.05, 52.95, 1.25, 2.6],
    [-0.98, 52.95, 0.66, 2.6],
    [0.6, 53.1, 1.1, 2.3],
    [-3.35, 55.7, 1.15, 2.2],
    [-2.05, 55.7, 1.25, 2.2],
    [-0.98, 55.7, 0.66, 2.2],
    [0.7, 55.6, 1.3, 2.1],
];

// Dark solar panels cover most of the white roof behind the range.
export function addShowBuildingRoof(put: Put): void {
    for (const [x, z, wide, deep] of PANELS) {
        put(new BoxGeometry(wide, 0.03, deep), '#2f3848', [x, ROOF + 0.05, z]);
    }
}
