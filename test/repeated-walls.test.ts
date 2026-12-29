import { Vector2 } from 'three';
import { describe, expect, it } from 'vitest';

import { exposedWalls, type Block } from '../page/scene/repeated-walls';

const box = (x0: number, z0: number, x1: number, z1: number, height: number): Block => ({
    corners: [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
    ].map(([x, z]) => new Vector2(x, z)),
    height,
});

// How much of the wall along a block's first side is drawn.
function drawn(blocks: readonly Block[], block: Block): number {
    const [from, to] = block.corners;
    if (!from || !to) return NaN;
    return exposedWalls(blocks)(block)(from, to).reduce((sum, [a, b]) => sum + a.distanceTo(b), 0);
}

describe('a wall that two buildings share', () => {
    it('is drawn by one of them when they are as tall as each other', () => {
        const pair = [box(0, 0, 4, 3, 1), box(0, 0, 4, 2, 1)];
        expect(pair.map((block) => drawn(pair, block)).toSorted()).toEqual([0, 4]);
    });

    it('is drawn by the taller of them', () => {
        const [low, high] = [box(0, 0, 4, 3, 1), box(0, 0, 4, 2, 2)];
        expect([low, high].map((block) => drawn([low, high], block))).toEqual([0, 4]);
    });

    it('is still drawn where only one of them stands', () => {
        const [long, short] = [box(0, 0, 4, 3, 1), box(1, 0, 2, 2, 2)];
        expect(drawn([long, short], long)).toBeCloseTo(3);
    });

    it('is drawn by both when they stand back to back', () => {
        const [south, north] = [box(0, 0, 4, 3, 1), box(0, -2, 4, 0, 2)];
        expect(drawn([south, north], south)).toBe(4);
    });
});
