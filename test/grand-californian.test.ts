import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { walkers } from '../page/scene/crowd';
import {
    addGrandCalifornian,
    grandCalifornianFootprints,
    WINGS,
} from '../page/scene/grand-californian';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { monorailCurve } from '../page/scene/monorail-line';
import { points } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { createRandom } from '../page/scene/random';
import { BACKSTAGE_WAYS } from '../tools/building-looks';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { insideAny, sceneryOf, strikes } from './sweep';

const pieces = createPieces({ windowed: true });
addGrandCalifornian(pieces);
const hotel = pieces.build(createUniforms());
const scenery = sceneryOf(hotel);
const parts = partsOf(addGrandCalifornian);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();
// The service lane between the hotel and Soarin'.
const inLane = (x: number, z: number) => x > -14.9 && x < -13.6 && z > 4.7 && z < 8.75;

describe("Disney's Grand Californian", () => {
    it('has no part that hangs in mid-air', () => {
        const spots = floating(parts).map(
            ({ box, colour }) => `${colour} ${round(box.getCenter(new Vector3()))}`,
        );
        expect(spots).toEqual([]);
    });

    it('has no two colours in one plane', () => {
        expect(flickering(parts, 0.02)).toEqual([]);
    });

    it('stays within its share of the triangles', () => {
        expect((hotel.geometry.index?.count ?? 0) / 3).toBeLessThan(16_000);
    });

    it('steps between wings of different heights', () => {
        expect(new Set(WINGS.map(({ high }) => high)).size).toBeGreaterThan(2);
    });

    it('leaves the monorail room to pass through its wings', () => {
        const curve = monorailCurve(RESORT);
        const line = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.2));
        const met = line.slice(1).flatMap((to, i) => {
            const from = line[i];
            if (!from || to.x > -14 || to.x < -43 || to.z < 5) return [];
            const middle = from.clone().lerp(to, 0.5);
            middle.y += 0.2;
            const size = new Vector3(0.3, 0.36, from.distanceTo(to));
            const ahead = to.clone().sub(from).setY(0);
            return strikes(scenery, middle, ahead, size) ? [round(middle)] : [];
        });
        expect(met).toEqual([]);
    });
});

describe('guests around the hotel', () => {
    const people = [13, 1, 2].flatMap((seed) => walkers(RESORT, createRandom(seed), 3500));
    const solid = insideAny(landFootprints(RESORT));

    it("cannot walk between Downtown Disney and the park beside Soarin'", () => {
        const caught = people.filter(({ from, to }) =>
            [0, 0.25, 0.5, 0.75, 1].some((t) =>
                inLane(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t),
            ),
        );
        expect(caught).toEqual([]);
        expect(solid(-14.3, 4.78)).toBe(true);
        expect(solid(-14.3, 8.62)).toBe(true);
    });

    it('find no path on the map there either', () => {
        const mapped = [...RESORT.paths, ...RESORT.plazas].flatMap((line) => points(line));
        expect(mapped.filter(({ x, y }) => inLane(x, y))).toEqual([]);
        expect(BACKSTAGE_WAYS.has(826286434)).toBe(true);
    });

    it('walk through the archway from Downtown Disney', () => {
        const inside = insideAny(grandCalifornianFootprints());
        expect(inside(-32.5, 6.5)).toBe(false);
        expect(inside(-31, 6.5)).toBe(true);
        const through = people.filter(
            ({ from, to }) =>
                Math.abs((from[0] + to[0]) / 2 + 32.5) < 0.4 &&
                Math.min(from[1], to[1]) < 7.9 &&
                Math.max(from[1], to[1]) > 5.2,
        );
        expect(through.length).toBeGreaterThan(0);
    });

    it("reach the hotel's own gate from the trail at Grizzly Peak", () => {
        // Few guests take this quiet way, so three crowds are too few to rely on
        const many = Array.from({ length: 10 }, (_, seed) =>
            walkers(RESORT, createRandom(seed + 1), 3500),
        ).flat();
        const near = many.filter(({ from, to }) =>
            [from, to].some(([x, z]) => x > -21.1 && x < -19.6 && z > 13.6 && z < 15),
        );
        expect(near.length).toBeGreaterThan(0);
    });

    it('stroll beside the pools', () => {
        const near = people.filter(
            ({ from: [x, z] }) => x > -31.6 && x < -24.6 && z > 15 && z < 22,
        );
        expect(near.length).toBeGreaterThan(5);
    });
});
