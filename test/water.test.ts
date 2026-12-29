import { Vector2, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { createWater } from '../page/scene/water';

// Closed the way the map closes them, with the first corner repeated at the end.
const square = (from: number, to: number) =>
    [
        [from, from],
        [to, from],
        [to, to],
        [from, to],
        [from, from],
    ].map(([x, y]) => new Vector2(x, y));

function areaOf(geometry: BufferGeometry): number {
    const position = geometry.getAttribute('position');
    const corners = [...(geometry.getIndex()?.array ?? [])];
    let area = 0;
    for (let i = 0; i < corners.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((step) => {
            const corner = corners[i + step] ?? 0;
            return new Vector2(position.getX(corner), position.getZ(corner));
        });
        if (a && b && c) area += Math.abs(b.clone().sub(a).cross(c.clone().sub(a))) / 2;
    }
    return area;
}

describe('the water', () => {
    it('leaves its islands dry when their outlines are closed', () => {
        const tint = { r: 0, g: 0, b: 0 };
        const lake = { shore: square(0, 10), islands: [square(2, 4), square(6, 8)], tint };
        expect(areaOf(createWater([lake, lake], createUniforms()).geometry)).toBeCloseTo(184);
    });
});
