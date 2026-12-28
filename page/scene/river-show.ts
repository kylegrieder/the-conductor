import { MathUtils } from 'three';

type Cue = readonly [seconds: number, laps: number, along: number];
export interface Cruise {
    // How far along the river a ship has come, or where it joins it from its berth.
    readonly along: number;
    // How much of the way it has gone from the river into its own berth, from 0 to 1.
    readonly berthed: number;
}

// From here the way into Fowler's Harbor lies straight ahead, clear of the bank.
const HARBOUR = 11.5;
// Each ship waits behind the island, then sails past the audience from their right to their left.
const CUES: Readonly<Record<string, readonly Cue[]>> = {
    'Mark Twain': [
        [-1200, 0, 0],
        [-200, 1, -31],
        [900, 1, -31],
        [1255, 1, -2],
        [1395, 1, 15.5],
        [2140, 2, 0],
    ],
    Columbia: [
        [-1440, 0, HARBOUR],
        [-300, 1, -24],
        [330, 1, -24],
        [545, 1, -2],
        [690, 1, HARBOUR],
    ],
};
const GLIDES = 60;
export const RIVER_CLOSES = -1500;
export const RIVER_OPENS = 2140;

// Where a ship is during Fantasmic!, by the seconds since it began.
export function cruiseAt(ship: string, seconds: number, lap: number): Cruise | undefined {
    const cues = CUES[ship];
    const [first, last] = [cues?.[0], cues?.at(-1)];
    if (!cues || !first || !last) return undefined;
    const next = cues.findIndex(([at]) => at > seconds);
    const [from, to] =
        next < 1 ? (next ? [last, last] : [first, first]) : [cues[next - 1], cues[next]];
    if (!from || !to) return undefined;
    const share = to[0] === from[0] ? 0 : (seconds - from[0]) / (to[0] - from[0]);
    const along = MathUtils.lerp(from[1] * lap + from[2], to[1] * lap + to[2], share);
    if (ship !== 'Columbia') return { along, berthed: 0 };
    const away = Math.min(seconds - first[0] + GLIDES, last[0] + GLIDES - seconds) / GLIDES;
    return { along, berthed: 1 - MathUtils.smoothstep(away, 0, 1) };
}
