import { Vector3 } from 'three';

import { spotsNear } from './matterhorn-rock';
import { noise } from './rock-shapes';

export type Piece = readonly [Vector3, Vector3, Vector3];

const LONGEST = 0.24;
// Breaks long faces up, always halving a side the same way, so that neighbours still meet.
export function split(face: Piece): readonly Piece[] {
    const [a, b, c] = face;
    const halves = [
        [a, b],
        [b, c],
        [c, a],
    ].map(([from, to]) =>
        from && to && from.distanceTo(to) > LONGEST ? from.clone().add(to).divideScalar(2) : null,
    );
    const [ab, bc, ca] = halves;
    const pieces = piecesOf(face, ab ?? null, bc ?? null, ca ?? null);
    return pieces.length === 1 ? pieces : pieces.flatMap(split);
}

type Half = Vector3 | null;
function piecesOf([a, b, c]: Piece, ab: Half, bc: Half, ca: Half): readonly Piece[] {
    if (ab && bc && ca)
        return [
            [a, ab, ca],
            [ab, b, bc],
            [ca, bc, c],
            [ab, bc, ca],
        ];
    if (ab && bc)
        return [
            [ab, b, bc],
            [a, ab, bc],
            [a, bc, c],
        ];
    if (bc && ca) return piecesOf([b, c, a], bc, ca, null);
    if (ca && ab) return piecesOf([c, a, b], ca, ab, null);
    if (ab)
        return [
            [a, ab, c],
            [ab, b, c],
        ];
    if (bc) return piecesOf([b, c, a], bc, null, null);
    if (ca) return piecesOf([c, a, b], ca, null, null);
    return [[a, b, c]];
}

// The middle that the crags jut out from.
const MIDDLE = { x: 10.6, z: -43.8 } as const;

// The layers of the rock, which dip to one side, each jutting out over a dark hollow.
function layer(angle: number, height: number): number {
    const at = height * 3.4 + Math.sin(angle * 2 + 0.6) * 0.8 + Math.sin(angle * 7 + height) * 0.22;
    const share = at - Math.floor(at);
    const strength = 0.4 + 0.6 * noise(Math.floor(at) * 1.9, Math.floor(angle * 2.7));
    return (share < 0.7 ? 0.07 - share * 0.17 : (share - 0.7) * 0.4 - 0.05) * strength;
}

// Upright blocks of rock as wide as a house, with a cleft between each and the next.
function block(angle: number, height: number): number {
    const across = angle * 3.6 + Math.sin(height * 2.1) * 0.35;
    const share = across - Math.floor(across);
    const cleft = Math.max(0, 1 - Math.min(share, 1 - share) / 0.16);
    return (noise(Math.floor(across), Math.floor(height * 1.1)) - 0.45) * 0.14 - cleft * 0.09;
}

const [STILL, FREE] = [0.24, 0.5];
// Leaves the rock alone beside a track, which has only just enough room, and round a cave.
function freedom({ x, y, z }: Vector3, caves: readonly Vector3[]): number {
    const near = spotsNear(x, z, FREE)
        .flat()
        .map(({ spot, away }) => Math.hypot(away, Math.max(0, Math.abs(spot.at.y - y) - 0.1)));
    const cave = caves.map((at) => Math.hypot(at.x - x, at.y - y, at.z - z) - 0.15);
    return Math.min(1, Math.max(0, (Math.min(FREE, ...near, ...cave) - STILL) / (FREE - STILL)));
}

// Moves a corner of the rock out or in, to where the crags put it.
export function craggy(at: Vector3, most: number, caves: readonly Vector3[]): Vector3 {
    const angle = Math.atan2(at.z - MIDDLE.z, at.x - MIDDLE.x);
    const ends = Math.min(1, Math.max(0, at.y / 0.3), Math.max(0, (most - at.y) / 0.3));
    const share = ends && ends * freedom(at, caves);
    if (share === 0) return at;
    const out = (layer(angle, at.y) + block(angle, at.y)) * share;
    return at.clone().add(new Vector3(Math.cos(angle) * out, 0, Math.sin(angle) * out));
}
