import { Vector3 } from 'three';

import { smoothRock } from './matterhorn-rock';
import { drawnAt, SUMMIT } from './matterhorn-track';
import { noise } from './rock-shapes';

// The bare foot of the mountain ends here, on a shoulder above every tunnel.
export const SHOULDER = drawnAt(23.2);
const [FROM, TO] = [drawnAt(20.4), drawnAt(SUMMIT - 0.4)];
// The survey stopped short of the summit, which is drawn from photographs above this.
const SURVEYED = drawnAt(40.5);
const LEANS = drawnAt(36);
const AXIS = { x: 10.56, z: -43.52 } as const;
const [LEVELS, AROUND] = [34, 92];

// Reaches of the cone at each level, from the survey as seen from its axis.
function reachAt(angle: number, height: number): number {
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const top = Math.min(height, SURVEYED);
    let reach = 2.6;
    while (reach > 0.12 && smoothRock(AXIS.x + dx * reach, AXIS.z + dz * reach) < top)
        reach -= 0.03;
    if (height <= SURVEYED) return reach;
    const share = (height - SURVEYED) / (TO - SURVEYED);
    return (
        Math.min(reach, 0.47) * (1 - share * 0.45 - Math.max(0, share - 0.8) * 1.1) +
        beak(angle, share)
    );
}

// The hook: the summit juts out to the south-west over a hollow in its own side.
function beak(angle: number, share: number): number {
    const facing = Math.max(0, Math.cos(angle - 2.4));
    const out = share < 0.62 ? -0.05 * Math.sin((share / 0.62) * Math.PI) : 0.06;
    return facing * (share > 0.9 ? 0.05 : out);
}

function lean(height: number): number {
    return 0.17 * Math.max(0, (height - LEANS) / (TO - LEANS)) ** 1.3;
}

// Ledges run round the cone in broken lines that dip and climb, each jutting out over the next.
function ledge(angle: number, height: number): number {
    const wave = height * 4.6 + Math.sin(angle * 3 + 1) * 0.55 + Math.sin(angle * 8 + height) * 0.3;
    const share = wave - Math.floor(wave);
    const strength = 0.35 + 0.65 * noise(Math.floor(wave), Math.floor(angle * 3.2));
    return (share < 0.72 ? 0.07 - share * 0.18 : (share - 0.72) * 0.46 - 0.06) * strength;
}

function pointAt(i: number, level: number): Vector3 {
    const jog = noise(i * 1.3, level * 2.1) - 0.5;
    const angle = ((i + jog * 0.5) / AROUND) * Math.PI * 2;
    const step = (TO - FROM) / LEVELS;
    const tilt = Math.sin(angle * 5 + level * 0.35) * 0.9 + Math.sin(angle * 11 + 2) * 0.5;
    const settled = Math.min(1, (LEVELS - level) / 6);
    const own = (noise(level, i * 1.9) - 0.5) * 0.3 + tilt * settled;
    const height = Math.min(TO, FROM + step * (level + own));
    const flute = Math.sin(angle * 19 + height * 1.3) * 0.014 + Math.sin(angle * 7) * 0.02;
    const reach = Math.max(0.1, reachAt(angle, height) + ledge(angle, height) + flute);
    const over = lean(height);
    return new Vector3(
        AXIS.x + Math.cos(angle) * reach - over,
        height,
        AXIS.z + Math.sin(angle) * reach + over * 0.8,
    );
}

// The four corners of every patch of the cone above the shoulder, and the ones that close its top.
export function peakPatches(): readonly (readonly Vector3[])[] {
    const rings = Array.from({ length: LEVELS + 1 }, (_, level) =>
        Array.from({ length: AROUND }, (__, i) => pointAt(i, level)),
    );
    const sides = rings.slice(1).flatMap((upper, level) =>
        upper.flatMap((d, i) => {
            const next = (i + 1) % AROUND;
            const [a, b, c] = [rings[level]?.[i], rings[level]?.[next], upper[next]];
            return a && b && c ? [[a, d, c, b]] : [];
        }),
    );
    const rim = rings.at(-1) ?? [];
    const top = rim
        .reduce((sum, at) => sum.addScaledVector(at, 1 / rim.length), new Vector3())
        .add(new Vector3(-0.03, 0.06, 0.02));
    return [...sides, ...rim.map((a, i) => [a, top, rim[(i + 1) % rim.length] ?? a])];
}
