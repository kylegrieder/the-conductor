import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

import { ShapeUtils } from 'three';
import { describe, expect, it } from 'vitest';

import { packMap, unpackMap } from '../page/map/packed-map';
import { contains, ring, ringArea } from '../page/scene/outline';
import { RIDES } from '../shared/rides';
import { stationOf } from '../page/scene/areas';
import { RESORT } from './map-fixture';

const file = readFileSync('page/map/resort.json');
const { rides, buildings, plazas } = unpackMap(JSON.parse(file.toString()));

describe('the resort map', () => {
    it('refuses a name that would come back as numbers', () => {
        const [first] = RESORT.rides;
        const rides = first ? [{ ...first, id: '~hello' }] : [];
        expect(() => packMap({ ...RESORT, rides })).toThrow('~hello');
    });

    it('packs every outline into text, whole steps and fractions alike', () => {
        const trees = [-4.8, -7.3, 1, 0, 1.001, -120.55, 88.8, 0];
        const packed = packMap({ ...RESORT, trees });
        expect(JSON.parse(packed)).toMatchObject({ trees: expect.any(String) });
        expect(unpackMap(JSON.parse(packed)).trees).toEqual(trees);
    });

    it('comes back from its packed form unchanged', () => {
        const outline = [-31.45, 33.35, 0.1, -80, 12.345, 0.3, 12.4, 0.2, 0, 0];
        const map = { ...RESORT, plazas: [outline], trees: [1.1, 2.2] };
        expect(unpackMap(JSON.parse(packMap(map)))).toEqual(map);
        expect(packMap(RESORT)).toBe(file.toString().trim());
    });

    it('places every ride exactly once, but for one that is all stations', () => {
        const placed = RIDES.filter(({ id }) => !stationOf(id)).map(({ id }) => id);
        expect(rides.map(({ id }) => id).toSorted()).toEqual(placed.toSorted());
    });

    it('keeps every ride inside the map', () => {
        const outside = rides.filter(({ x, z }) => x < -52 || x > 36 || z < -80 || z > 62);
        expect(outside).toEqual([]);
    });

    it('keeps ride columns from overlapping', () => {
        const crowded = rides.flatMap((a, i) =>
            rides
                .slice(i + 1)
                .filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 1)
                .map((b) => [a.id, b.id]),
        );
        expect(crowded).toEqual([]);
    });

    it('keeps the parks apart', () => {
        const parks = new Map(RIDES.map(({ id, park }) => [id, park]));
        const misplaced = rides.filter(({ id, z }) => (parks.get(id) === 'dl' ? z > -10 : z < 5));
        expect(misplaced).toEqual([]);
    });

    it('has no plaza whose outline crosses itself, which would spill guests outside it', () => {
        const spilt = plazas.map((plaza) => {
            const corners = ring(plaza);
            const filled = ShapeUtils.triangulateShape(corners, []).map((triangle) =>
                Math.abs(ShapeUtils.area(triangle.flatMap((i) => corners[i] ?? []))),
            );
            const sum = filled.reduce((total, part) => total + part, 0);
            return +Math.abs(sum - Math.abs(ringArea(corners))).toFixed(4);
        });
        expect(spilt.filter((area) => area > 0.0001)).toEqual([]);
    });

    it('leaves the hotel beside California Adventure to be drawn by hand', () => {
        const hotel = buildings.filter(({ outline }) => contains(ring(outline), -20, 6));
        expect(hotel).toEqual([]);
    });

    it('stays small', () => {
        expect(gzipSync(file).length).toBeLessThan(130_000);
    });
});
