import { describe, expect, it } from 'vitest';

import { PIER_ROOFS } from '../page/scene/pier-roofs';
import { crowdsLoop, LOOP_PLANTS } from '../page/scene/pier-plants';
import { contains, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('the pier', () => {
    it('has the photographed palms and shrubs inside the coaster’s loop, and nothing else', () => {
        const grown = plants(RESORT, createRandom(7));
        for (const { x, z } of LOOP_PLANTS)
            expect({ x, z, there: grown.some((each) => each.x === x && each.z === z) }).toEqual({
                x,
                z,
                there: true,
            });
        expect(grown.filter(({ x, z }) => crowdsLoop(x, z))).toEqual([]);
    });

    it('carries the machines on its halls, with none past an edge', () => {
        const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
        for (const { turn = 0, units } of PIER_ROOFS)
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
