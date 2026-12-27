import { describe, expect, it } from 'vitest';

import { findAreas, joinAreas } from '../tools/trace-cartoon/areas';
import { maskOf, type Grid } from '../tools/trace-cartoon/grid';
import { contours, signedArea, simplify } from '../tools/trace-cartoon/outlines';

const square = (grid: Grid, k: number, from: number, to: number) => {
    const [x, y] = [k % grid.width, Math.floor(k / grid.width)];
    return x >= from && x <= to && y >= from && y <= to;
};

describe('contours', () => {
    it('outlines a square and its hole in opposite directions', () => {
        const grid = { width: 12, height: 12 };
        const ring = maskOf(grid, (k) => square(grid, k, 2, 9) && !square(grid, k, 4, 7));
        const areas = contours(Float32Array.from(ring), grid, 0.5).map(signedArea);
        // The level runs half way between pixels, which cuts each corner by an eighth.
        expect(areas).toEqual([63.5, -15.5]);
    });
});

describe('simplify', () => {
    it('keeps only the corners of a square', () => {
        const side = [0, 1, 2, 3];
        const line = [
            ...side.map((i) => [i, 0] as const),
            ...side.map((i) => [4, i] as const),
            ...side.map((i) => [4 - i, 4] as const),
            ...side.map((i) => [0, 4 - i] as const),
        ];
        expect(simplify(line, 0.5)).toEqual([
            [0, 0],
            [4, 0],
            [4, 4],
            [0, 4],
        ]);
    });
});

describe('joinAreas', () => {
    const grid = { width: 30, height: 10 };
    // A larger blob on the left and a smaller one eight pixels to its right.
    const blobs = () =>
        maskOf(grid, (k) => {
            const [x, y] = [k % grid.width, Math.floor(k / grid.width)];
            return y >= 2 && y <= 6 && ((x >= 2 && x <= 7) || (x >= 15 && x <= 18));
        });
    const everywhere = { anchor: () => true, piece: () => true };

    it('draws a line to a piece within reach', () => {
        const mask = blobs();
        joinAreas(mask, grid, { ...everywhere, widestGap: 20 });
        expect(findAreas(mask, grid).list).toHaveLength(1);
    });

    it('rubs out a piece that is too far off', () => {
        const mask = blobs();
        joinAreas(mask, grid, { ...everywhere, widestGap: 2 });
        expect(findAreas(mask, grid).list.map((area) => area.x1)).toEqual([7]);
    });
});
