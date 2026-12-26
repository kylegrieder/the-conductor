import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, type Span } from './boxes';
import type { Pieces, Put } from './pieces';

export type Spot = readonly [x: number, z: number];

export const GLASS = '#33505c';

export interface Front {
    // From one end to the other, with the street on the right-hand side.
    readonly from: Spot;
    readonly to: Spot;
    readonly posts: string;
    readonly shade?: string;
    readonly sign?: string;
    // The height of the glass, and of the row of windows above it.
    readonly high?: number;
    readonly upper?: Span;
}

// Draws along one wall, with x running along it and z out of it.
export function alongWall(pieces: Pieces, from: Spot, to: Spot) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
    const put = pieces.group(...middle, 1, { turn: Math.atan2(-dz, dx) });
    return { put, half: Math.hypot(dx, dz) / 2 };
}

function addPosts(put: Put, front: Front, half: number, high: number): void {
    const bays = Math.max(1, Math.round((half * 2) / 0.5));
    for (let i = 0; i <= bays; i++) {
        const x = (half - 0.05) * ((2 * i) / bays - 1);
        addBox(put, front.posts, [x - 0.022, x + 0.022], [0, high + 0.05], [-0.02, 0.045]);
        if (!front.upper) continue;
        const [low, top] = front.upper;
        addBox(put, front.posts, [x - 0.016, x + 0.016], [low - 0.02, top + 0.02], [-0.02, 0.04]);
    }
}

// Shop windows between posts, with a shade and a plain sign over them.
export function addFront(pieces: Pieces, front: Front): void {
    const { from, to, shade, sign, high = 0.34, upper } = front;
    const { put, half } = alongWall(pieces, from, to);
    const wide: Span = [-half + 0.05, half - 0.05];
    addBox(put, GLASS, wide, [0.03, high], [-0.02, 0.02]);
    if (upper) addBox(put, GLASS, wide, upper, [-0.02, 0.022]);
    addPosts(put, front, half, high);
    if (shade) addBox(put, shade, wide, [high + 0.02, high + 0.055], [-0.03, 0.2]);
    if (!sign) return;
    const reach = Math.min(0.42, half * 0.6);
    addBox(put, sign, [-reach, reach], [high + 0.07, high + 0.17], [-0.03, 0.06]);
}

// Slim posts under a flat roof on any oval, with an opening through it if asked.
export function addOval(
    put: Put,
    [x, y, z]: readonly [number, number, number],
    [wide, deep]: readonly [number, number],
    colour: string,
    turn = 0,
): void {
    const slab = new CylinderGeometry(1, 0.9, 1, 24).scale(wide, 0.07, deep).rotateY(turn);
    put(slab, colour, [x, y, z]);
}

export const boxFootprint = ([west, east]: Span, [north, south]: Span): Flat => [
    ...[west, north, east, north],
    ...[east, south, west, south],
];
