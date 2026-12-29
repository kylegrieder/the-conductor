import type { ResortMap } from '../map/types';
import { trackHeight } from '../scene/embankment';
import { curveOf } from '../scene/railroad-line';

const GROUND = trackHeight(0, 0);
// South of here the track stands as high as today, over the way into what was Critter Country.
const RAISED = -38.2;
const RAMP = 5.4;

// The old line came down to the ground before it went round the head of the river.
export function oldHeight(x: number, z: number): number {
    if (z > RAISED || x > -8) return trackHeight(x, z);
    const share = Math.min(1, Math.max(0, 1 - (RAISED - z) / RAMP));
    return GROUND + (trackHeight(x, RAISED) - GROUND) * share * share * (3 - 2 * share);
}

export const oldCurve = ({ railroad }: ResortMap) => curveOf(railroad, oldHeight, true);
