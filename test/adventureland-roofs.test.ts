import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAdventurelandRoofs } from '../page/scene/adventureland-roofs';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { isRedrawn } from '../page/scene/redrawn';
import { RESORT } from './map-fixture';

describe('the blocks of Adventureland', () => {
    it('are redrawn where the map has River Belle Terrace, the grill and the Bazaar', () => {
        const blocks = RESORT.buildings.filter(({ outline }) => {
            const [x = 0, z = 0] = outline;
            return x > -15 && x < -9 && z > -30 && z < -26 && isRedrawn(outline);
        });
        expect(blocks).toHaveLength(4);
    });

    it('keep their roofs low and over their own ground', () => {
        const pieces = createPieces({ windowed: true, rooted: true });
        addAdventurelandRoofs(pieces);
        const { min, max } = new Box3().setFromObject(pieces.build(createUniforms()));
        expect(max.y).toBeLessThan(1.3);
        expect(min.y).toBeGreaterThan(-0.01);
        expect([min.x > -15.3, max.x < -7.4, min.z > -30.1, max.z < -25.9]).not.toContain(false);
    });
});

describe('the jungle', () => {
    it('is thick with trees, none of them in the river', () => {
        const trees = plants(RESORT, createRandom(7)).filter(
            ({ x, z, kind }) => kind !== 'shrub' && x > -13 && x < -3.8 && z > -24.6 && z < -12.5,
        );
        expect(trees.length).toBeGreaterThan(110);
        const banks = RESORT.green.map(({ outline }) => ring(outline));
        const ashore = trees.filter(({ x, z }) => banks.some((bank) => contains(bank, x, z)));
        expect(ashore.length / trees.length).toBeGreaterThan(0.9);
    });
});
