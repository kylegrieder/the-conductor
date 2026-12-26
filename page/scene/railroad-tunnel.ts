import { BoxGeometry } from 'three';

import type { Pieces } from './pieces';
import { addButte, type RockPaint } from './rock-shapes';

// The two ends of the railroad's tunnel under Tiana's Bayou Adventure, each facing out.
export const MOUTHS = [
    { x: -33.78, z: -34.42, turn: 3.34, tall: 1.02 },
    { x: -32.28, z: -30.95, turn: 0.49, tall: 0.84 },
] as const;
const [NORTH, SOUTH] = MOUTHS;
const FRAME = '#5a3e2a';

export const inTunnel = (x: number, z: number): boolean =>
    x > -35 && x < -31 && z > NORTH.z && z < SOUTH.z;

// Earth over the track at each end, where the hill is still too low to hide a train.
export function addTunnel(pieces: Pieces, earth: RockPaint): void {
    for (const { x, z, turn, tall } of MOUTHS) {
        const put = pieces.group(x, z, 1, { turn });
        put(new BoxGeometry(0.5, tall, 0.03), '#15100c', [0, tall / 2, 0]);
        for (const side of [-0.28, 0.28]) {
            put(new BoxGeometry(0.07, tall + 0.06, 0.12), FRAME, [side, tall / 2 + 0.03, 0.02]);
        }
        put(new BoxGeometry(0.74, 0.1, 0.4), FRAME, [0, tall + 0.06, -0.11]);
        addButte(put, [0, -0.42], [1, 0.8], [0, tall + 0.2], earth);
    }
}
