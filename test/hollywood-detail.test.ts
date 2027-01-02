import { describe, expect, it } from 'vitest';

import { ANIMATION_MACHINES } from '../page/scene/animation-roof';
import { HOLLYWOOD_TREES, inBacklotGrove } from '../page/scene/hollywood-trees';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('Hollywood Land', () => {
    const grown = plants(RESORT, createRandom(7));

    it('has shade trees in the backlot where no palm grows', () => {
        for (const [x, z] of HOLLYWOOD_TREES)
            expect({ x, z, there: grown.some((each) => each.x === x && each.z === z) }).toEqual({
                x,
                z,
                there: true,
            });
        const grove = grown.filter(({ x, z }) => inBacklotGrove(x, z));
        expect(grove.filter(({ kind }) => kind === 'palm')).toEqual([]);
    });

    it('keeps the walls and machines of the animation building on its roof', () => {
        for (const [x, z, wide, deep] of Object.values(ANIMATION_MACHINES.units).flat()) {
            expect(x - wide / 2).toBeGreaterThan(9.4);
            expect(x + wide / 2).toBeLessThan(16.68);
            expect(z - deep / 2).toBeGreaterThan(17.55);
            expect(z + deep / 2).toBeLessThan(21.78);
        }
    });
});
