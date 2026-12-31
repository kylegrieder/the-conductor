import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { HEIGHT_SCALE } from '../page/scene/building-mesh';
import { addDisneylandHotel, HOTEL_TOWERS } from '../page/scene/disneyland-hotel';
import type { Pieces } from '../page/scene/pieces';
import { addParkingStructures, DECKS, roofBays, roofOf } from '../page/scene/parking-structures';
import { addPixarPlaceHotel, PLACE_SLABS, PLACE_TOWER } from '../page/scene/pixar-place-hotel';
import { resortWestFootprints } from '../page/scene/resort-west';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { insideAny } from './sweep';

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ['Disneyland Hotel', addDisneylandHotel],
    ['Pixar Place Hotel', addPixarPlaceHotel],
    ['parking structures', addParkingStructures],
];

describe('the hotels west of the parks', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        expect(parts.length).toBeGreaterThan(20);
        const spots = floating(parts).map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        expect(flickering(partsOf(draw), 0.02)).toEqual([]);
    });

    it('stand as high as their floors, above everything round them', () => {
        for (const { height, floors } of [...HOTEL_TOWERS, PLACE_TOWER]) {
            const metres = (height / HEIGHT_SCALE / floors) * 10;
            expect(metres).toBeGreaterThan(3);
            expect(metres).toBeLessThan(4);
        }
    });

    it('have cars parked only in the bays on their roofs, none in another', () => {
        const cars = roofBays(RESORT);
        expect(cars.length).toBeGreaterThan(800);
        for (const { at } of cars) {
            const [x, y, z] = at;
            const deck = DECKS.find((one) => z > one.z[0] && z < one.z[1]);
            expect(x).toBeGreaterThan(deck?.x[0] ?? Infinity);
            expect(x).toBeLessThan(deck?.x[1] ?? -Infinity);
            expect(y).toBeCloseTo(roofOf({ floors: 6 }), 1);
        }
        const spots = new Set(cars.map(({ at: [x, , z] }) => `${x.toFixed(2)},${z}`));
        expect(spots.size).toBe(cars.length);
    });

    it('stand where the map has them, and are solid', () => {
        const solid = insideAny(resortWestFootprints());
        for (const { x, z } of [...HOTEL_TOWERS, ...PLACE_SLABS]) expect(solid(x, z)).toBe(true);
        for (const [x, z] of [
            [-73.4, -0.3],
            [-72.6, 17],
            [-67, 6],
            [-80, 14],
            [-51, 29],
            [-51.8, 35],
        ] as const) {
            expect(solid(x, z)).toBe(true);
        }
        expect(solid(-73, 12.8)).toBe(false);
        expect(solid(-47, 32)).toBe(false);
    });
});
