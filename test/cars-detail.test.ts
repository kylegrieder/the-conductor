import { describe, expect, it } from 'vitest';

import { CARS_ROOFS } from '../page/scene/cars-roofs';
import { CARS_TREES } from '../page/scene/cars-trees';
import { contains, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('Cars Land', () => {
    it('grows its full-size trees with room for every crown', () => {
        const grown = plants(RESORT, createRandom(7));
        for (const [x, z, size] of CARS_TREES) {
            const sizes = grown.filter((each) => each.x === x && each.z === z);
            expect({ x, z, sizes: sizes.map((each) => each.size) }).toEqual({
                x,
                z,
                sizes: [size],
            });
        }
    });

    it('carries the machines on its roofs, with none past an edge', () => {
        const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
        for (const { turn = 0, units } of CARS_ROOFS)
            for (const [x, z, wide, deep] of Object.values(units).flat()) {
                const corners = [-0.5, 0.5].flatMap((a) =>
                    [-0.5, 0.5].map((b) => {
                        const [across, down] = [a * wide, b * deep];
                        return [
                            x + across * Math.cos(turn) + down * Math.sin(turn),
                            z - across * Math.sin(turn) + down * Math.cos(turn),
                        ] as const;
                    }),
                );
                const off = corners.filter(([cx, cz]) => !blocks.some((b) => contains(b, cx, cz)));
                expect({ x, z, off }).toEqual({ x, z, off: [] });
            }
    });
});
