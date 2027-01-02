import { describe, expect, it } from 'vitest';

import { BAYOU_ROOFS } from '../page/scene/bayou-roofs';
import { BAYOU_TREES } from '../page/scene/bayou-trees';
import { crownRoom } from '../page/scene/crown-room';
import { contains, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('Bayou Country', () => {
    it('grows its full-size trees with room for every crown', () => {
        const grown = plants(RESORT, createRandom(7));
        const fitted = crownRoom(RESORT);
        for (const [x, z, size] of BAYOU_TREES) {
            expect(grown.filter((each) => each.x === x && each.z === z)).toHaveLength(1);
            expect({ x, z, size: fitted({ kind: 'round', x, z, size })?.size }).toEqual({
                x,
                z,
                size,
            });
        }
    });

    it('carries the machines on its roofs, with none past an edge', () => {
        const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
        for (const { turn = 0, units } of BAYOU_ROOFS)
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
