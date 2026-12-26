import { onBuenaVista } from './buena-ground';
import { TROLLEY, TROLLEY_CURVE } from './trolley-line';

type Spot = readonly [x: number, z: number];

const CLEAR = TROLLEY.width / 2 + 0.05;
// Long enough to cross at a slant, but not to stroll down the middle of the track.
const LONGEST = 0.75;
const STEP = 0.06;
const RAILS = TROLLEY_CURVE.getSpacedPoints(260);

const onRails = (x: number, z: number): boolean =>
    RAILS.some((at) => Math.abs(at.x - x) < CLEAR && Math.hypot(at.x - x, at.z - z) < CLEAR);

// Tells whether a straight walk only crosses the trolley's rails, and never follows them.
export function keepsOffRails([x0, z0]: Spot, [x1, z1]: Spot): boolean {
    if (!onBuenaVista(x0, z0) && !onBuenaVista(x1, z1)) return true;
    const length = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(length / STEP));
    let along = 0;
    for (let i = 0; i <= steps; i++) {
        const share = i / steps;
        const here = onRails(x0 + (x1 - x0) * share, z0 + (z1 - z0) * share);
        along = here ? along + length / steps : 0;
        if (along > LONGEST) return false;
    }
    return true;
}
