import { BoxGeometry, IcosahedronGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { shareCorners } from '../page/scene/share-corners';

describe('shareCorners', () => {
    it.each([
        ['a box', () => new BoxGeometry(1, 2, 3).toNonIndexed(), 24],
        ['a faceted ball', () => new IcosahedronGeometry(1, 0), 60],
    ])('draws %s exactly as before, from no more points than it needs', (_, make, most) => {
        const [before, after] = [make(), shareCorners(make())];
        const again = after.toNonIndexed();
        expect(after.getAttribute('position').count).toBeLessThanOrEqual(most);
        for (const name of ['position', 'normal', 'uv']) {
            const [was, is] = [before, again].map((shape) => shape.getAttribute(name).array);
            expect(is?.length).toBe(was?.length);
            const moved = [...(was ?? [])].filter((n, i) => Math.abs(n - (is?.[i] ?? 9)) > 1e-4);
            expect(moved).toEqual([]);
        }
    });
});
