import { afterEach, describe, expect, it, vi } from 'vitest';

import { lampPosts } from '../page/scene/ground';
import { paintShade } from '../page/scene/ground-paint';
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

describe('the painted ground', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('is kept in memory, where losing the graphics chip cannot empty it', () => {
        const getContext = vi.fn(() => null);
        vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext }) });
        expect(() => paintShade(RESORT)).toThrow('cannot paint');
        expect(getContext).toHaveBeenCalledWith('2d', { willReadFrequently: true });
    });
});
