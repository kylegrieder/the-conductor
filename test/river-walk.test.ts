import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addCafeHall, CAFE_HALL } from '../page/scene/cafe-orleans';
import { createUniforms } from '../page/scene/materials';
import { newOrleansFootprints } from '../page/scene/new-orleans';
import { contains, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { PLANK_WALK, TERRACES } from '../page/scene/river-walk';
import { STREET_TREES } from '../page/scene/street-trees';
import { RESORT } from './map-fixture';

const houses = newOrleansFootprints().map(ring);

describe('the walk along the Rivers of America', () => {
    it('keeps its planks out of the river and clear of every house', () => {
        const rivers = RESORT.water.map(({ outline }) => ring(outline));
        for (const [x, z] of PLANK_WALK) {
            expect([...rivers, ...houses].some((corners) => contains(corners, x, z))).toBe(false);
        }
    });

    it('has its terraces between the planks and the square', () => {
        const spots = TERRACES.flatMap(ring);
        expect(Math.min(...spots.map(({ y }) => y))).toBeGreaterThan(-27.2);
        expect(Math.max(...spots.map(({ y }) => y))).toBeLessThan(-24.4);
    });
});

describe('the shade trees of New Orleans Square', () => {
    it('stand beside the houses, never in them', () => {
        const trees = STREET_TREES.filter(({ x, z }) => x < -16 && x > -26 && z < -21 && z > -28);
        expect(trees).toHaveLength(8);
        const inside = trees.filter(({ x, z }) => houses.some((house) => contains(house, x, z)));
        expect(inside).toEqual([]);
    });
});

describe('the Café Orleans', () => {
    it('has a pale hipped roof over its own hall', () => {
        const pieces = createPieces({ windowed: true, rooted: true });
        addCafeHall(pieces);
        const { min, max } = new Box3().setFromObject(pieces.build(createUniforms()));
        expect(max.y).toBeCloseTo(1.3);
        expect(min.x).toBeCloseTo(Math.min(...CAFE_HALL.map(([x]) => x)));
    });
});
