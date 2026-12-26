import { onBuenaVista } from './buena-ground';
import { onHollywood } from './hollywood-ground';
import { TROLLEY, TROLLEY_CURVE, TROLLEY_LENGTH, TROLLEY_WAITS } from './trolley-line';

type Spot = readonly [x: number, z: number];

const CLEAR = TROLLEY.width / 2 + 0.05;
// Long enough to cross at a slant, but not to stroll down the middle of the track.
const LONGEST = 0.75;
const STEP = 0.06;
const PIECES = 450;
const RAILS = TROLLEY_CURVE.getSpacedPoints(PIECES).map(({ x, z }, i) => {
    const along = (i / PIECES) * TROLLEY_LENGTH;
    const waits = TROLLEY_WAITS.some((at) => Math.abs(at - along) < TROLLEY.length / 2 + 0.08);
    return { x, z, waits };
});

const onLine = (x: number, z: number) => onBuenaVista(x, z) || onHollywood(x, z);

// Tells whether a straight walk only crosses the trolley's rails, and not where a car waits.
export function keepsOffRails([x0, z0]: Spot, [x1, z1]: Spot): boolean {
    if (!onLine(x0, z0) && !onLine(x1, z1)) return true;
    const length = Math.hypot(x1 - x0, z1 - z0);
    const [west, east] = [Math.min(x0, x1) - CLEAR, Math.max(x0, x1) + CLEAR];
    const [north, south] = [Math.min(z0, z1) - CLEAR, Math.max(z0, z1) + CLEAR];
    const near = RAILS.filter(({ x, z }) => x > west && x < east && z > north && z < south);
    if (near.length === 0) return true;
    const steps = Math.max(1, Math.ceil(length / STEP));
    let along = 0;
    for (let i = 0; i <= steps; i++) {
        const share = i / steps;
        const [x, z] = [x0 + (x1 - x0) * share, z0 + (z1 - z0) * share];
        const under = near.filter((at) => Math.hypot(at.x - x, at.z - z) < CLEAR);
        if (under.some(({ waits }) => waits)) return false;
        along = under.length ? along + length / steps : 0;
        if (along > LONGEST) return false;
    }
    return true;
}
