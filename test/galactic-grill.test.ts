import { describe, expect, it } from 'vitest';

import { addGalacticGrill, GRILL_PARASOLS } from '../page/scene/galactic-grill';
import { contains, ring } from '../page/scene/outline';
import { TOMORROWLAND_TREES } from '../page/scene/tomorrowland-trees';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';

const SPOTS = GRILL_PARASOLS.flatMap(([, spots]) => spots);
const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
const indoors = ([x, z]: readonly [number, number, ...number[]]) =>
    blocks.some((block) => contains(block, x, z));

describe('the Galactic Grill', () => {
    it('has nothing floating in the air and no planes that flicker', () => {
        const parts = partsOf((pieces) => addGalacticGrill(pieces.group(0, 0)));
        expect(floating(parts).map(({ colour, box }) => [colour, box.min])).toEqual([]);
        expect(flickering(parts, 0.0006)).toEqual([]);
    });

    it('has its parasols outdoors, none of them inside another', () => {
        expect(SPOTS.length).toBeGreaterThan(45);
        expect(SPOTS.filter(indoors)).toEqual([]);
        const crowded = SPOTS.filter(([x, z], i) =>
            SPOTS.slice(i + 1).some(([x2, z2]) => Math.hypot(x - x2, z - z2) < 0.25),
        );
        expect(crowded).toEqual([]);
    });
});

describe('the trees of Tomorrowland', () => {
    it('stand outside its buildings', () => {
        expect(TOMORROWLAND_TREES.filter(indoors)).toEqual([]);
    });
});
