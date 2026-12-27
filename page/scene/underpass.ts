import type { Vector2 } from 'three';

// Where Disneyland Drive runs beneath the shopping street, between two planted walls.
export const UNDERPASS = {
    x: [-47.72, -45.48],
    north: [-2.2, -1.4],
    south: [1.25, 2.05],
    // The middles of its two roads.
    roads: [-47.2, -45.97],
} as const;
const DEPTH = 0.5;
// How far inside the walls the road starts to sink, and where it has sunk, so that no car shows.
const SINK = [0.33, 0.57] as const;
const [NORTH, SOUTH] = [UNDERPASS.north[0], UNDERPASS.south[1]];
const WALL_ENDS = [NORTH, SOUTH] as const;
const BENDS = [
    ...SINK.map((inside) => NORTH + inside),
    ...SINK.map((inside) => SOUTH - inside),
] as const;

const across = (x: number) => x > UNDERPASS.x[0] && x < UNDERPASS.x[1];

// How far a road lies below the ground.
export function sunkAt(x: number, z: number): number {
    if (!across(x) || z <= NORTH || z >= SOUTH) return 0;
    const share = (Math.min(z - NORTH, SOUTH - z) - SINK[0]) / (SINK[1] - SINK[0]);
    return DEPTH * Math.min(Math.max(share, 0), 1);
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

// The parts of a line that lie in the open.
export function outsideUnderpass(line: readonly Vector2[]): readonly (readonly Vector2[])[] {
    const parts: Vector2[][] = [[]];
    line.forEach((point, i) => {
        parts.at(-1)?.push(point);
        const next = line[i + 1];
        const [first, second] = next ? cutAt(point, next, WALL_ENDS) : [];
        if (!first || !second) return;
        parts.at(-1)?.push(first);
        parts.push([second]);
    });
    return parts;
}
