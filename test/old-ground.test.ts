import { Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { SAND_BANKS } from '../page/1955/frontierland';
import { FREEWAY, isCleared, ROADS } from '../page/1955/groves';
import { createGuests } from '../page/1955/guests';
import { poolsOf } from '../page/1955/lamps';
import type { OldPark } from '../page/1955/old-park';
import { HUB_TABLES } from '../page/1955/old-street';
import { bays, parkedCars } from '../page/1955/outside';
import { roomIn } from '../page/1955/room';
import { createRoads } from '../page/1955/roads';
import { tableSpots } from '../page/1955/tables';
import { oldTrees } from '../page/1955/trees';
import packed from '../page/map/1955.json';
import { unpackMap } from '../page/map/packed-map';
import { createUniforms } from '../page/scene/materials';
import { contains, points } from '../page/scene/outline';
import { CAR_LANE, RAILS } from '../page/scene/street-route';

const park = unpackMap<OldPark>(packed);
const kindAt = (x: number, z: number) =>
    park.areas.findLast(({ outline }) => contains(points(outline), x, z))?.kind;

describe('the ground of 1955', () => {
    it('is red concrete in Town Square, along Main Street and round the hub', () => {
        expect(kindAt(-2.8, -13)).toBe('rose');
        expect(kindAt(-0.3, -22)).toBe('rose');
        expect(park.ways.filter(({ kind }) => kind === 'rose')).toHaveLength(2);
    });

    it('is dark asphalt before the gates', () => {
        expect(kindAt(0.4, -4)).toBe('asphalt');
    });

    it('has trees on the lawns in the middle of the hub', () => {
        const near = oldTrees(park).filter(({ x, z }) => Math.hypot(x - 0.1, z + 33.3) < 1.8);
        expect(near.length).toBeGreaterThanOrEqual(8);
    });

    it('keeps every table round the hub out of the way of the traffic', () => {
        const road = [CAR_LANE, RAILS].flatMap((curve) => curve.getSpacedPoints(600));
        for (const { at, count, spread } of HUB_TABLES)
            for (const [x, z] of tableSpots(at, count, spread))
                expect(
                    Math.min(...road.map((spot) => Math.hypot(spot.x - x, spot.z - z))),
                ).toBeGreaterThan(0.27);
    });

    it('has no guest walking sideways through the turnstiles', () => {
        const ways = createGuests(park, createUniforms()).object.geometry.getAttribute('way');
        const through = Array.from({ length: ways.count }, (_, i) => i).filter((i) => {
            const [x, z, toX, toZ] = [ways.getX(i), ways.getY(i), ways.getZ(i), ways.getW(i)];
            const isAtGates = Math.max(z, toZ) > -6.9 && Math.min(z, toZ) < -5.6;
            return (
                isAtGates &&
                Math.max(x, toX) > -4.9 &&
                Math.min(x, toX) < 5.7 &&
                Math.abs(toX - x) > 0.5
            );
        });
        expect(through).toEqual([]);
    });

    it('lights the forecourt after dark', () => {
        expect(poolsOf(park).some(({ x, z }) => Math.hypot(x - 0.4, z + 5) < 1)).toBe(true);
    });

    it('keeps the sand banks and the pines off the trails, and the pines small', () => {
        const clear = roomIn(park);
        for (const [x, z, size] of SAND_BANKS)
            expect(clear(x, z, size * 1.75), `${x},${z}`).toBe(true);
        const pines = oldTrees(park).filter(
            ({ kind, x, z }) => kind === 'conifer' && x < -8 && x > -20 && z < -39.5 && z > -53,
        );
        expect(pines.length).toBeGreaterThan(10);
        for (const { size } of pines) expect(size * 1.8).toBeLessThan(0.35);
    });

    it('parks only a few cars on the side lots that were still bare earth', () => {
        expect(park.earthLots).toHaveLength(2);
        const cars = parkedCars(park);
        const share = (lot: OldPark['lots'][number]) =>
            cars.filter(([x, z]) => contains(points(lot), x, z)).length / bays(lot).length;
        for (const lot of park.earthLots) expect(share(lot)).toBeLessThan(0.3);
        for (const lot of park.lots.slice(0, 2)) expect(share(lot)).toBeGreaterThan(0.7);
    });
});

describe('the roads round the park of 1955', () => {
    it('keep orange trees off the freeway and the strip down to Katella', () => {
        const [[ax, az], [bx, bz]] = FREEWAY;
        for (const share of [0.45, 0.5, 0.55])
            expect(isCleared(ax + (bx - ax) * share, az + (bz - az) * share)).toBe(true);
        for (const z of [26, 40, 60]) expect(isCleared(4, z)).toBe(true);
        expect(isCleared(20, 40)).toBe(false);
    });

    it('pass under the freeway without running into its bank', () => {
        const roads = createRoads(createUniforms());
        roads.updateMatrixWorld();
        const [[ax, az]] = FREEWAY;
        const meets = [
            { from: [ROADS.harbor.x, az - ax + ROADS.harbor.x - 6], way: [0, 1] },
            { from: [ROADS.ball.z - az + ax - 6, ROADS.ball.z], way: [1, 0] },
        ] as const;
        for (const { from, way } of meets)
            for (const aside of [-0.4, 0, 0.4]) {
                const start = new Vector3(from[0] + way[1] * aside, 0.15, from[1] + way[0] * aside);
                const ray = new Raycaster(start, new Vector3(way[0], 0, way[1]), 0, 12);
                expect(ray.intersectObject(roads, true)).toEqual([]);
            }
    });
});
