import { Box3, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addLamplightLounge } from '../page/scene/lamplight-lounge';
import { createUniforms } from '../page/scene/materials';
import { points } from '../page/scene/outline';
import { addPierCanopy } from '../page/scene/pier-canopy';
import { addPierGateway } from '../page/scene/pier-gateway';
import { DECK, surveyed } from '../page/scene/pier-level';
import { createPieces } from '../page/scene/pieces';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const pieces = createPieces({ windowed: true, rooted: true });
for (const add of [addPierGateway, addPierCanopy, addLamplightLounge]) add(pieces);
const built: Mesh = pieces.build(createUniforms());
const scenery = sceneryOf(built);

const DOWN = new Vector3(0, -1, 0);
const roofAt = (x: number, z: number) => firstHit(scenery, new Vector3(x, 4, z), DOWN, 4)?.y ?? 0;

describe('the canopy between the lounge and the shop', () => {
    const eyes = DECK + 0.2;

    it('is open from the gateway to the boardwalk', () => {
        for (const x of [-17.1, -16.87, -16.6]) {
            const from = new Vector3(x, eyes, 41.42);
            expect(firstHit(scenery, from, new Vector3(0, 0, 1), 1.5), `${x}`).toBeUndefined();
        }
    });

    it('is open between its posts on both sides', () => {
        for (const z of [41.75, 42.2, 42.6]) {
            const from = new Vector3(-16.85, eyes, z);
            expect(firstHit(scenery, from, new Vector3(1, 0, 0), 0.7), `${z}`).toBeUndefined();
        }
    });

    it('covers the whole way in', () => {
        for (const x of [-17.3, -16.87, -16.3])
            for (const z of [41.6, 42.2, 42.8])
                expect(
                    firstHit(scenery, new Vector3(x, eyes, z), new Vector3(0, 1, 0), 2),
                ).toBeDefined();
    });
});

describe('Lamplight Lounge', () => {
    it.each([
        ['canopy ridge', -16.85, 42.1, 11.1],
        ['canopy eaves', -17.38, 42.1, 9.1],
        ['glass tower eaves', -18.45, 41.78, 11.6],
        ['tent mast', -16.78, 44.48, 9.8],
    ])('has its %s as high as the survey from the air found it', (_, x, z, metres) => {
        // Half a metre is as close as the survey's points lie to the edges of the roofs
        expect(Math.abs(roofAt(x, z) - surveyed(metres))).toBeLessThan(0.06);
    });

    it('has no wall across its docks', () => {
        const crossing = RESORT.fences.filter(({ line }) =>
            points(line).some(({ x, y: z }) => x > -20.9 && x < -18 && z > 41 && z < 45.1),
        );
        expect(crossing).toEqual([]);
    });

    it('holds no broken numbers', () => {
        const { min, max } = new Box3().setFromObject(built);
        expect([...min.toArray(), ...max.toArray()].every(Number.isFinite)).toBe(true);
    });
});
