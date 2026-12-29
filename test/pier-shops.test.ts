import { Box3, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { contains, points, ring } from '../page/scene/outline';
import { addPierDecks } from '../page/scene/pier-decks';
import { addPierShops, shopFootprints } from '../page/scene/pier-shops';
import { createPieces } from '../page/scene/pieces';
import { raisedAt } from '../page/scene/raised-ways';
import { BOARDWALK } from '../page/scene/waterfront-ways';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const built = (add: (pieces: ReturnType<typeof createPieces>) => void): Mesh => {
    const pieces = createPieces({ windowed: true, rooted: true });
    add(pieces);
    return pieces.build(createUniforms());
};
const shops = built(addPierShops);
const [store = [], stand = []] = shopFootprints();

describe('the shops on the curved boardwalk', () => {
    it("fill the outlines the map gives Knick's Knacks and the ice cream stand", () => {
        const drawn = RESORT.buildings.filter(({ style }) => style === 'drawn');
        for (const [outline, x, z] of [
            [store, -15, 42.8],
            [stand, -13.6, 43.5],
        ] as const) {
            const mapped = drawn.find((building) => contains(ring(building.outline), x, z));
            const corners = points(mapped?.outline ?? []);
            expect(corners.length).toBeGreaterThan(3);
            const away = corners.map((at) =>
                Math.min(...points(outline).map((corner) => corner.distanceTo(at))),
            );
            expect(Math.max(...away)).toBeLessThan(0.25);
        }
    });

    it('rise about five metres above the deck, as the survey from the air shows', () => {
        const roof = (x: number, z: number) =>
            firstHit(sceneryOf(shops), new Vector3(x, 3, z), new Vector3(0, -1, 0), 3)?.y ?? 0;
        expect(roof(-15.3, 42.4) - BOARDWALK.rise).toBeCloseTo(0.59, 1);
        expect(roof(-13.5, 43.4) - BOARDWALK.rise).toBeLessThan(0.55);
    });

    it('have the deck at their doors', () => {
        // Just outside each door and the stand's counter
        for (const [x, z] of [
            [-15.69, 43.17],
            [-14.94, 43.39],
        ] as const)
            expect(raisedAt(x, z)).toBeCloseTo(BOARDWALK.rise, 2);
        expect(raisedAt(-13.93, 43.83)).toBeCloseTo(BOARDWALK.rise, 2);
    });

    it('hold no broken numbers', () => {
        const { min, max } = new Box3().setFromObject(shops);
        expect([...min.toArray(), ...max.toArray()].every(Number.isFinite)).toBe(true);
    });
});

describe('the fence of billboards along the curved boardwalk', () => {
    const deck = sceneryOf(built(addPierDecks));

    it('hides backstage from guests on the bend', () => {
        for (const z of [45.2, 45.7, 46.2, 46.6]) {
            const eyes = new Vector3(-13.5, BOARDWALK.rise + 0.2, z);
            expect(firstHit(deck, eyes, new Vector3(1, 0, 0), 1), `${z}`).toBeDefined();
        }
    });
});
