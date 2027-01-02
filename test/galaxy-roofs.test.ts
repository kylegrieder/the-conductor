import { describe, expect, it } from 'vitest';

import { archAt, GALAXY_ROOFS, HUT, HUT_ROOF, SHED_ROOF } from '../page/scene/galaxy-roofs';
import { contains, ring } from '../page/scene/outline';
import { isRedrawn } from '../page/scene/redrawn';
import { RESORT } from './map-fixture';

describe('the roofs of Galaxy’s Edge', () => {
    it('carry their machines, with none past an edge', () => {
        const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
        for (const { turn = 0, units } of GALAXY_ROOFS)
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

    it.each([
        ['at the far end of the forest', SHED_ROOF],
        ['beside the A-wing', HUT_ROOF],
    ])('arch gently over the shed %s', (_, arch) => {
        const [edge, crest] = [archAt(arch, 0), archAt(arch, 0.5)];
        expect(crest - edge).toBeGreaterThan(0.08);
        expect(crest - edge).toBeLessThan(0.25);
        expect(archAt(arch, 1)).toBeCloseTo(edge, 5);
    });

    it('keep the shed beside the A-wing within its walls', () => {
        const walls = RESORT.buildings.map(({ outline }) => ring(outline));
        const own = walls.find((corners) => contains(corners, HUT.x, HUT.z)) ?? [];
        const [cos, sin] = [Math.cos(HUT.turn), Math.sin(HUT.turn)];
        for (const x of [HUT_ROOF.west, HUT_ROOF.east])
            for (const z of [HUT_ROOF.back[0], HUT_ROOF.front])
                expect(contains(own, HUT.x + x * cos + z * sin, HUT.z - x * sin + z * cos)).toBe(
                    true,
                );
    });

    it('leave out the block that lies over the woods, and no other', () => {
        const gone = RESORT.buildings.filter(({ outline }) => {
            const corners = ring(outline);
            return isRedrawn(outline) && contains(corners, -26.7, -54.7);
        });
        expect(gone).toHaveLength(1);
        const beside = RESORT.buildings.filter(({ outline }) =>
            contains(ring(outline), -23, -53.9),
        );
        expect(beside.some(({ outline }) => !isRedrawn(outline))).toBe(true);
    });
});
