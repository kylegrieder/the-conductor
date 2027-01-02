import { describe, expect, it } from 'vitest';

import { GRIZZLY_PINES } from '../page/scene/grizzly-pines';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('the pines of Grizzly Peak', () => {
    it('stand at their full size round the river ride', () => {
        const grown = plants(RESORT, createRandom(7));
        for (const [x, z] of GRIZZLY_PINES) {
            const here = grown.find((each) => each.x === x && each.z === z);
            expect({ x, z, kind: here?.kind, tall: (here?.size ?? 0) > 0.8 }).toEqual({
                x,
                z,
                kind: 'conifer',
                tall: true,
            });
        }
    });
});
