import { Color, Vector3 } from 'three';

import type { Flat } from '../map/types';
import type { Put } from './pieces';
import { drift, painted, rows, strataPaint, strip, type Face, type Strata } from './rock-faces';

export interface TunnelPoint {
    readonly at: Vector3;
    readonly side: Vector3;
    // Half the width of what passes through.
    readonly half: number;
}

export interface Tunnel {
    readonly points: readonly TunnelPoint[];
    // How high the opening is above what passes through it, and how much wider.
    readonly clear: number;
    readonly margin?: number;
    // How far the rock reaches out from the opening to its left and right, and above it.
    readonly walls: readonly [left: number, right: number];
    readonly cover: number;
    readonly rock: Strata;
    readonly seed: number;
    // Rock that shows on the underside of a short arch, which daylight reaches.
    readonly lining?: 'rock';
    // Which end is stopped with rock, and with darkness in front of the end of the road.
    readonly closed?: 'first' | 'last';
    // Rock that ends in a blunt face instead of a rounded dome.
    readonly blunt?: true;
}

const ARCH = 9;
const OUTER = 11;
// How far in front of the end of its road the darkness of a closed tunnel hangs.
export const CURTAIN = 0.24;
const DARK = new Color('#1b1512');
const DIM = new Color('#5c3a2a');

const step = (i: number, count: number) => (i / (count - 1)) * Math.PI;

// The opening, with upright sides and a rounded top, from the left foot to the right.
function opening({ at, side, half }: TunnelPoint, clear: number, margin: number): Vector3[] {
    return Array.from({ length: ARCH }, (_, i) => {
        const angle = step(i, ARCH);
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const out = -Math.sign(cos) * Math.abs(cos) ** 0.5 * (half + margin);
        const up = i === 0 || i === ARCH - 1 ? -at.y : clear * sin ** 0.6;
        return at
            .clone()
            .addScaledVector(side, out)
            .setY(at.y + up);
    });
}

function shell(tunnel: Tunnel, point: TunnelPoint, index: number): Vector3[] {
    const { points, clear, margin = 0.05, walls, cover, seed, blunt } = tunnel;
    const { at, side, half } = point;
    const share = index / (points.length - 1);
    // Domes shrink towards their mouths
    const swell = blunt ? 1 : 0.72 + 0.28 * Math.sin(share * Math.PI);
    const top = at.y + clear + cover * swell;
    return Array.from({ length: OUTER }, (_, i) => {
        const angle = step(i, OUTER);
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const rough = 0.8 + 0.4 * drift(i * 1.7 + index * 0.9, seed);
        const reach = half + margin + (cos > 0 ? walls[0] : walls[1]) * swell * rough;
        const out = -Math.sign(cos) * Math.abs(cos) ** 0.62 * reach;
        const y = Math.min(
            top,
            top * sin ** 0.55 * (0.9 + 0.16 * drift(i * 2.3 + index, seed + 3)),
        );
        return at
            .clone()
            .addScaledVector(side, out)
            .setY(Math.max(0, i % (OUTER - 1) ? y : 0));
    });
}

// The rock face round a mouth, between the opening and the outside of the hill.
function mouth(inner: readonly Vector3[], outer: readonly Vector3[]): Face[] {
    const wide = Array.from({ length: OUTER }, (_, i) => {
        const at = (i / (OUTER - 1)) * (ARCH - 1);
        const [from, to] = [inner[Math.floor(at)], inner[Math.ceil(at)]];
        return from && to ? from.clone().lerp(to, at % 1) : new Vector3();
    });
    return strip(wide, outer);
}

// Fills an opening from foot to foot.
function plug(ring: readonly Vector3[]): Face[] {
    const top = ring[(ARCH - 1) / 2] ?? new Vector3();
    return ring.flatMap((from, i): Face[] => {
        const to = ring[(i + 1) % ring.length];
        return to && from !== top && to !== top ? [[from, to, top]] : [];
    });
}

export function addTunnel(put: Put, tunnel: Tunnel): void {
    const { points, clear, margin = 0.05, rock, closed, lining } = tunnel;
    const inner = points.map((point) => opening(point, clear, margin));
    const outer = points.map((point, i) => shell(tunnel, point, i));
    const [first, last] = [0, points.length - 1];
    const ends = [first, last].flatMap((i) => mouth(inner[i] ?? [], outer[i] ?? []));
    put(painted([...rows(outer), ...ends], strataPaint(rock)), 'painted', [0, 0, 0]);
    put(
        painted(
            rows(inner),
            lining ? strataPaint(rock) : (_, __, dice) => (dice > 0.5 ? DIM : DARK),
        ),
        'painted',
        [0, 0, 0],
    );
    if (!closed) return;
    const line = closed === 'first' ? points : points.toReversed();
    const [back, end, next] = line;
    if (!back || !end || !next) return;
    put(painted(plug(opening(back, clear, margin)), strataPaint(rock)), 'painted', [0, 0, 0]);
    // Far enough in front of the end of the road to hide a whole car that stops there
    const ahead = next.at.clone().sub(end.at).setY(0).setLength(CURTAIN);
    const dark = { ...end, at: end.at.clone().add(ahead) };
    put(
        painted(plug(opening(dark, clear, margin)), () => DARK),
        'painted',
        [0, 0, 0],
    );
}

const foot = (at: Vector3 | undefined): number[] => (at ? [at.x, at.z] : []);

// The ground that the rock stands on, on each side of the way through.
export function tunnelFootprints(tunnel: Tunnel): readonly Flat[] {
    const inner = tunnel.points.map((point) => opening(point, tunnel.clear, tunnel.margin ?? 0.05));
    const outer = tunnel.points.map((point, i) => shell(tunnel, point, i));
    return tunnel.points.slice(1).flatMap((_, i) =>
        [
            [0, 0],
            [ARCH - 1, OUTER - 1],
        ].map(([a = 0, b = 0]) => [
            ...foot(inner[i]?.[a]),
            ...foot(inner[i + 1]?.[a]),
            ...foot(outer[i + 1]?.[b]),
            ...foot(outer[i]?.[b]),
        ]),
    );
}
