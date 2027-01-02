import { describe, expect, it } from 'vitest';
import { spentBuffers } from '../page/scene/renderer';

const NAMES = { COLOR_ATTACHMENT0: 1, DEPTH_ATTACHMENT: 2 };

describe('buffers that nobody reads after a scene is drawn', () => {
    it('are the depth and the separate samples, once those are merged into the picture', () => {
        expect(spentBuffers(NAMES, 4, false)).toEqual([2, 1]);
    });

    it('leave out the colour where the samples go straight into the picture', () => {
        expect(spentBuffers(NAMES, 4, true)).toEqual([2]);
    });

    it('leave out the colour where there is only one sample, because that is the picture', () => {
        expect(spentBuffers(NAMES, 0, false)).toEqual([2]);
        expect(spentBuffers(NAMES, 0, true)).toEqual([2]);
    });

    it('leave out the depth where the corners are about to be shaded by it', () => {
        expect(spentBuffers(NAMES, 4, false, true)).toEqual([1]);
        expect(spentBuffers(NAMES, 4, true, true)).toEqual([]);
    });
});
