import { CircleGeometry, TetrahedronGeometry, type BufferGeometry } from 'three';

import { WALL } from './architecture';
import type { Put } from './pieces';
import type { Point } from './timber';

const TURN = Math.PI * 2;

// A toothed wheel or a starfish, flat and facing along +z.
export function star(points: number, reach: number, notch: number): BufferGeometry {
    const geometry = new CircleGeometry(reach, points * 2);
    const position = geometry.getAttribute('position');
    for (let i = 2; i < position.count; i += 2)
        position.setXY(i, position.getX(i) * notch, position.getY(i) * notch);
    return geometry;
}

export function ringLine(reach: number, y: number, count: number, turn = 0): readonly Point[] {
    return Array.from({ length: count + 1 }, (_, i) => {
        const angle = turn + (i / count) * TURN;
        return [Math.sin(angle) * reach, y, Math.cos(angle) * reach] as const;
    });
}

// So many places from one end to the other, both ends included.
export function between(from: Point, to: Point, count: number): readonly Point[] {
    const at = (share: number, k: 0 | 1 | 2) => from[k] + (to[k] - from[k]) * share;
    return Array.from({ length: count }, (_, i) => {
        const share = count > 1 ? i / (count - 1) : 0;
        return [at(share, 0), at(share, 1), at(share, 2)] as const;
    });
}

// Bulbs are too small and too many for a rounder shape.
export function addBulbs(
    put: Put,
    spots: readonly Point[],
    colour = '#ffdca4',
    size = 0.009,
): void {
    for (const at of spots)
        put(new TetrahedronGeometry(size * 1.2), colour, at, undefined, WALL.neon);
}
