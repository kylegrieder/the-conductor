import type { Vector2 } from 'three';

import type { Span } from './boxes';

// Where Disneyland Drive runs beneath the shopping street, between two planted walls.
export const UNDERPASS = {
    x: [-47.72, -45.48],
    north: [-2.2, -1.4],
    south: [1.25, 2.05],
    // The middles of its two roads.
    roads: [-47.2, -46.06],
    depth: 0.6,
} as const;
const [NORTH, SOUTH] = [UNDERPASS.north[0], UNDERPASS.south[1]];

// The open cutting that the road sinks through on either side, whose south end stops short of a monorail post.
export const CUTTING = { x: [-47.63, -45.61], north: -8.4, south: 8.4 } as const;
export const RAMPS: readonly { readonly z: Span; readonly falls: 1 | -1 }[] = [
    { z: [CUTTING.north, NORTH], falls: 1 },
    { z: [SOUTH, CUTTING.south], falls: -1 },
];
const ENDS = [CUTTING.north, CUTTING.south] as const;
const BENDS = [CUTTING.north, NORTH, SOUTH, CUTTING.south] as const;

const across = (x: number) => x > UNDERPASS.x[0] && x < UNDERPASS.x[1];

export const isUnderDeck = (z: number): boolean => z >= NORTH && z <= SOUTH;

// How far a road lies below the ground.
export function sunkAt(x: number, z: number): number {
    if (!across(x)) return 0;
    const share = Math.min(
        (z - CUTTING.north) / (NORTH - CUTTING.north),
        (CUTTING.south - z) / (CUTTING.south - SOUTH),
    );
    return UNDERPASS.depth * Math.min(Math.max(share, 0), 1);
}

function cutAt(from: Vector2, to: Vector2, heights: readonly number[]): Vector2[] {
    return heights
        .map((z) => (z - from.y) / (to.y - from.y))
        .filter((share) => share > 0 && share < 1)
        .toSorted((a, b) => a - b)
        .map((share) => from.clone().lerp(to, share))
        .filter(({ x }) => across(x));
}

// The corners a road needs between two points to bend down into the underpass and out again.
export const bendsBetween = (from: Vector2, to: Vector2): Vector2[] => cutAt(from, to, BENDS);

// The parts of a line that lie level with the ground.
export function outsideUnderpass(line: readonly Vector2[]): readonly (readonly Vector2[])[] {
    const parts: Vector2[][] = [[]];
    line.forEach((point, i) => {
        parts.at(-1)?.push(point);
        const next = line[i + 1];
        const [first, second] = next ? cutAt(point, next, ENDS) : [];
        if (!first || !second) return;
        parts.at(-1)?.push(first);
        parts.push([second]);
    });
    return parts;
}
