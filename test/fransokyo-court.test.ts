import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { BREAD_TOWER } from '../page/scene/fransokyo-fronts';
import { METRE } from '../page/scene/levels';
import { createUniforms } from '../page/scene/materials';
import { contains, points, ring, ringCentre } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { raisedAt } from '../page/scene/raised-ways';
import { addFransokyoTerrace } from '../page/scene/fransokyo-terrace';
import { UMBRELLA_BROWN } from '../page/scene/umbrellas';
import { addSanFransokyo } from '../page/scene/san-fransokyo';
import { parasolPoles } from '../page/scene/waterfront-parasols';
import { RESORT } from './map-fixture';
import { partsOf } from './parts';
import { firstHit, sceneryOf } from './sweep';

const pieces = createPieces({ windowed: true, rooted: true });
addSanFransokyo(pieces);
const square: Mesh = pieces.build(createUniforms());
const scenery = sceneryOf(square);

// The tables between the beer hall, Rita's and Lucky Fortune Cookery.
const TABLES = [-11.7, 37.5, -9.9, 37.2, -8.2, 37.6, -8.1, 39.3, -9.6, 40, -10.6, 39.7];

describe('the tables of San Fransokyo Square', () => {
    it('stand under umbrellas, close together', () => {
        const poles = parasolPoles()
            .map((pole) => ringCentre(points(pole)))
            .filter(({ x, y }) => contains(ring(TABLES), x, y));
        expect(poles.length).toBeGreaterThanOrEqual(25);
    });

    it('have no trees among them', () => {
        const trees = plants(RESORT, createRandom(3)).filter(({ x, z }) =>
            contains(ring(TABLES), x, z),
        );
        expect(trees).toEqual([]);
    });
});

describe('the shops of San Fransokyo Square', () => {
    const DOWN = new Vector3(0, -1, 0);

    it("raise the bakery's silo sixteen metres, where the survey from the air found it", () => {
        const { x, z } = BREAD_TOWER;
        const top = firstHit(scenery, new Vector3(x, 4, z), DOWN, 4)?.y ?? 0;
        expect(Math.abs(top - 16 * METRE)).toBeLessThan(0.15);
        expect(Math.hypot(x + 6.65, z - 33.05)).toBeLessThan(0.1);
    });

    it('leave the way open under the beer hall', () => {
        const from = new Vector3(-12.62, 0.2, 38.1);
        expect(firstHit(scenery, from, new Vector3(0, 1, 0), 1)?.y).toBeGreaterThan(0.4);
    });
});

describe('the terrace beside the beer hall', () => {
    // Along the water, from the red bridge to the far corner
    const terrace = ring([-13.1, 36.87, -15.1, 38.4, -14.3, 39.4, -12.45, 37.95]);

    it('lies at the height of the ground', () => {
        const heights = [-13, -13.5, -14, -14.5].map((x) => raisedAt(x, 37 + (-13 - x) * 0.76));
        expect(heights).toEqual([0, 0, 0, 0]);
    });

    it('is shaded by brown umbrellas from end to end', () => {
        const brown = partsOf(addFransokyoTerrace).filter(({ colour, box }) => {
            const { x, y } = box.getCenter(new Vector3());
            return colour === UMBRELLA_BROWN.slice(1) && y < 0.4 && x < 0;
        });
        const spots = new Set(
            brown.map(({ box }) => {
                const { x, z } = box.getCenter(new Vector3());
                expect(contains(terrace, x, z)).toBe(true);
                return `${x.toFixed(1)},${z.toFixed(1)}`;
            }),
        );
        expect(spots.size).toBeGreaterThanOrEqual(9);
    });
});
