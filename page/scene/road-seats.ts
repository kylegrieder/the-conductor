import type { RideAlongKey } from '../ride-alongs';
import { AUTOPIA_SPEED, LANE, LONG_ROAD } from './autopia-road';
import { alongAt, circuitOf } from './circuit';
import { MATTERHORN_SLEDS, sledPace } from './matterhorn-sleds';
import { isOutside, matterhornCurve } from './matterhorn-track';
import { cycleAt } from './ride-cycle';
import type { Seat } from './ride-path';
import { LITTLE_LINE, LITTLE_TRAIN } from './storybook';

// Everything up to here is the long way up through the dark.
const SUMMIT_AT = 16;
// The track passes through its own bend soon after this, which one cave could not hold.
const GLACIER = { from: 24, to: 27, gap: 0.17 } as const;

function sled(): Seat {
    const side = 'tomorrow';
    const curve = matterhornCurve(side);
    const circuit = circuitOf(curve, sledPace);
    const clock = { power: 0, turned: 0 };
    const { cycle, into } = MATTERHORN_SLEDS;
    return {
        curve,
        speed: 1.2,
        high: 0.135,
        distanceAt: (seconds) =>
            alongAt(circuit, cycleAt(cycle, seconds + into, clock).turned) + 0.04,
        roomAt(_, __, along) {
            if (isOutside(side, along)) return undefined;
            if (along < SUMMIT_AT) return 'frost';
            // Long enough for a blink between the two
            if (Math.abs(along - GLACIER.from) < GLACIER.gap) return undefined;
            return along > GLACIER.from && along < GLACIER.to ? 'glacier' : 'ice';
        },
    };
}

// The rides that follow a road or a track of their own without hurrying, and the bobsleds.
export const GENTLE_SEATS = {
    matterhorn: sled,
    // Just ahead of the engine, which would otherwise hide the way
    casey: () => ({
        curve: LITTLE_LINE.curve,
        speed: LITTLE_TRAIN.speed,
        high: 0.19,
        distanceAt: (seconds, length) =>
            ((seconds * LITTLE_TRAIN.speed + 0.1) / LITTLE_LINE.length) * length,
    }),
    autopia: () => ({
        curve: LONG_ROAD.curve,
        speed: AUTOPIA_SPEED,
        high: 0.165,
        aside: -LANE,
        distanceAt: (seconds, length) => ((seconds * AUTOPIA_SPEED) / LONG_ROAD.length) * length,
    }),
} as const satisfies Partial<Record<RideAlongKey, () => Seat>>;
