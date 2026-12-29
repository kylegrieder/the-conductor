import { describe, expect, it } from 'vitest';

import { hoursBetweenLabels } from '../page/timeline-view';

describe('the hours under the timeline', () => {
    it.each([
        [1100, 24, 3],
        [340, 33, 6],
        [180, 33, 12],
    ])('on a line %i pixels wide for %i hours are %i apart', (width, hours, apart) => {
        expect(hoursBetweenLabels(width, hours)).toBe(apart);
    });
});
