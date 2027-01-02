import { describe, expect, it } from 'vitest';

import { planCrowd } from '../page/scene/crowd-plan';
import { contains, ring } from '../page/scene/outline';
import { RAILS } from '../page/scene/street-route';
import {
    BACKSTAGE_TREES,
    onSquareIsland,
    SQUARE_TREES,
    SQUARE_BEDS,
} from '../page/scene/town-square';
import { RESORT } from './map-fixture';

const solid = SQUARE_BEDS.map((outline) => ring(outline));
const isSolid = (x: number, z: number) => solid.some((outline) => contains(outline, x, z));

describe('Town Square', () => {
    it('stands no tree in a building or on the rails', () => {
        const rails = RAILS.getSpacedPoints(800);
        const astray = [...SQUARE_TREES, ...BACKSTAGE_TREES].filter(
            ([x, z]) =>
                RESORT.buildings.some(({ outline }) => contains(ring(outline), x, z)) ||
                rails.some((at) => Math.hypot(at.x - x, at.z - z) < 0.12),
        );
        expect(astray).toEqual([]);
    });

    it('keeps the beds and the terrace off the rails', () => {
        const astray = RAILS.getSpacedPoints(800).filter(({ x, z }) => isSolid(x, z));
        expect(astray).toEqual([]);
    });

    it('has the flagpole on its island and the station off it', () => {
        expect(onSquareIsland(0.35, -13.6)).toBe(true);
        expect(onSquareIsland(0.4, -11)).toBe(false);
    });

    it('keeps guests out of the flowers and off the terrace behind the station', () => {
        const stops = planCrowd(RESORT, 3, 5000).stops.flat();
        const inside = stops.filter(({ spot: [x, z] }) => isSolid(x, z));
        expect(inside).toEqual([]);
    });
});
