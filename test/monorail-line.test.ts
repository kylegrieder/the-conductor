import { describe, expect, it } from 'vitest';

import { monorailPosts, SLID } from '../page/scene/monorail-line';
import { RESORT } from './map-fixture';

describe('the monorail', () => {
    it('has slid each post that stood in the way', () => {
        const posts = monorailPosts(RESORT);
        const gaps = SLID.map(([x, z, by]) => {
            const gap = Math.min(...posts.map(([px, pz]) => Math.hypot(px - x, pz - z)));
            return gap / Math.abs(by);
        });
        gaps.forEach((gap) => expect(gap).toBeCloseTo(1, 1));
    });
});
