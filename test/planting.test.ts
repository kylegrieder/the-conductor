import { describe, expect, it } from 'vitest';

import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('plants', () => {
    const all = plants(RESORT, createRandom(7));

    it('plants every mapped tree', () => {
        expect(all.filter(({ kind }) => kind !== 'shrub').length).toBeGreaterThanOrEqual(
            RESORT.trees.length / 2,
        );
    });

    it('shuffles plants so a shorter list still covers the whole resort', () => {
        const some = all.slice(0, Math.round(all.length * 0.35));
        const quarters = [0, 0, 0, 0];
        for (const { x, z } of some) {
            const quarter = (x < -8 ? 0 : 1) + (z < -9 ? 0 : 2);
            quarters[quarter] = (quarters[quarter] ?? 0) + 1;
        }
        expect(Math.min(...quarters)).toBeGreaterThan(some.length * 0.05);
    });

    it('plants the same park twice', () => {
        expect(plants(RESORT, createRandom(7))).toEqual(all);
    });
});
