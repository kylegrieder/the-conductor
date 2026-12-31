import { describe, expect, it } from 'vitest';

import { planLateLight } from '../page/scene/late-light';
import { contains, edgeDistance, extent, points, segments } from '../page/scene/outline';
import { BUS_ROUTES } from '../page/scene/bus-routes';
import { DECKS } from '../page/scene/parking-structures';
import { RESORT } from './map-fixture';

const { at } = planLateLight(RESORT);
type Spot = readonly [x: number, z: number];

const name = ([x, z]: Spot) => `${x.toFixed(1)},${z.toFixed(1)}`;
const along = (line: readonly number[]): readonly Spot[] =>
    segments(line).map(([from, to]) => [(from.x + to.x) / 2, (from.y + to.y) / 2]);

describe('the lamps that stay on after the parks close', () => {
    it('are those of every parking lot, wherever it lies', () => {
        const lots = [...RESORT.parking, ...RESORT.surroundings.parking];
        expect(lots.length).toBeGreaterThan(20);
        const spots = lots.flatMap((lot) => {
            const corners = points(lot);
            const { x0, x1, z0, z1 } = extent(corners);
            return Array.from({ length: Math.ceil((x1 - x0) * (z1 - z0)) }, (_, i): Spot => [
                x0 + (i % Math.ceil(x1 - x0)),
                z0 + Math.floor(i / Math.ceil(x1 - x0)),
            ]).filter(([x, z]) => contains(corners, x, z) && edgeDistance(corners, x, z) > 1);
        });
        expect(spots.length).toBeGreaterThan(1000);
        expect(spots.filter((spot) => at(...spot) < 0.8).map(name)).toEqual([]);
    });

    it('are those of the parking structures', () => {
        const middles = DECKS.map(({ x: [x0, x1], z: [z0, z1] }): Spot => [
            (x0 + x1) / 2,
            (z0 + z1) / 2,
        ]);
        expect(middles.map((spot) => at(...spot))).toEqual(middles.map(() => 1));
    });

    it('are those of the public streets, but where a venue bridges them', () => {
        const spots = RESORT.streets
            .flatMap(({ line }) => along(line))
            .filter(([, z]) => z < -12 || z > 6);
        expect(spots.length).toBeGreaterThan(100);
        expect(spots.filter((spot) => at(...spot) < 0.85).map(name)).toEqual([]);
    });
});

describe('the lamps that go down with the parks', () => {
    it('are those at every ride', () => {
        const lit = RESORT.rides.filter(({ x, z }) => at(x, z) > 0);
        expect(lit.map(({ x, z }) => name([x, z]))).toEqual([]);
    });

    it('are those of the bus stops', () => {
        const stops = BUS_ROUTES.flatMap(({ off }) => off)
            .map(([x, z]): Spot => [x, z])
            .filter(([x, z]) => x > 10 && x < 29 && z < 5);
        expect(stops.length).toBeGreaterThan(20);
        expect(stops.filter((spot) => at(...spot) > 0.5).map(name)).toEqual([]);
    });

    it('end in a soft edge everywhere', () => {
        const steps = Array.from({ length: 1800 }, (_, i) => -110 + i * 0.1).flatMap((x) =>
            [-70, -40, -8, 1, 18, 33, 50].map((z) => Math.abs(at(x + 0.1, z) - at(x, z))),
        );
        expect(Math.max(...steps)).toBeLessThan(0.12);
    });
});
