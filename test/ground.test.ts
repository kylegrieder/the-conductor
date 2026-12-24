import { describe, expect, it } from 'vitest';

import { lampPosts } from '../page/scene/ground';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('lampPosts', () => {
    it('lights the paths at an even spacing', () => {
        const map = { ...RESORT, paths: [[0, 0, 16, 0]], plazas: [] };
        const posts = lampPosts(map, createRandom(1));
        expect(posts.length / 3).toBe(10);
        expect(posts.every(Number.isFinite)).toBe(true);
    });
});
