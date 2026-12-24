import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import type { ResortMap } from '../page/map/types';
import { contains, ring, ringArea, ringCentre } from '../page/scene/outline';
import { RIDES } from '../shared/rides';

const file = readFileSync('page/map/resort.json');
const { rides, buildings } = JSON.parse(file.toString()) as ResortMap;

describe('the resort map', () => {
    it('places every ride exactly once', () => {
        expect(rides.map(({ id }) => id).toSorted()).toEqual(RIDES.map(({ id }) => id).toSorted());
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

    it('includes the hotel beside California Adventure', () => {
        const hotel = buildings
            .map(({ outline }) => ring(outline))
            .filter((outline) => contains(outline, -20, 10) || ringArea(outline) > 60)
            .filter((outline) => ringCentre(outline).x < -15 && ringCentre(outline).y > 3);
        expect(hotel.length).toBeGreaterThan(0);
        expect(buildings.filter(({ style }) => style === 'timber')).toHaveLength(1);
    });

    it('stays small', () => {
        expect(gzipSync(file).length).toBeLessThan(130_000);
    });
});
