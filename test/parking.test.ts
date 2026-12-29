import { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { dayLevel, parkedAt } from '../shared/parking';
import { CLOSED, SAMPLES, STEP_MS } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { BAY } from '../page/scene/lot-bays';
import { createUniforms } from '../page/scene/materials';
import { contains, points, segments } from '../page/scene/outline';
import { createParkedCars, lotBays } from '../page/scene/parked-cars';
import { parkedShape } from '../page/scene/parking-structures';
import { nearSegment, surroundingTrees } from '../page/scene/surrounding-spots';
import { RESORT } from './map-fixture';
import { makeSnapshot } from './snapshot-fixture';

const HOUR = 3_600_000;
const at = (time: string, day = '2026-12-23') => Date.parse(`${day}T${time}:00-08:00`);
const id = RIDES[0]?.id ?? '';
const END = at('13:00');

// One ride whose wait yesterday and today each stay the same.
const days = (yesterday: number, today: number, end = END) =>
    makeSnapshot({
        end,
        rides: [
            {
                id,
                series: Array.from({ length: SAMPLES }, (_, i) => {
                    const time = end - (SAMPLES - 1 - i) * STEP_MS;
                    if (time < at('01:00')) return yesterday;
                    return time < at('08:00') ? CLOSED : today;
                }),
            },
        ],
    });

describe('how full the parking is', () => {
    it('follows how busy the day is', () => {
        const [quiet, busy] = [days(10, 8), days(10, 30)].map((day) => parkedAt(day, END));
        expect(quiet).toBeLessThan(0.55);
        expect(busy).toBeGreaterThan(0.85);
        expect(busy).toBeLessThan(1);
    });

    it('fills through the morning and empties at night', () => {
        const day = days(30, 30);
        const hours = ['05:00', '08:00', '10:00', '13:00'].map((time) => parkedAt(day, at(time)));
        expect(hours).toEqual([...hours].sort((a, b) => a - b));
        expect(hours[0]).toBeLessThan(0.06);
        expect(parkedAt(day, at('23:00', '2026-12-22'))).toBeLessThan(0.6);
    });

    it('does not change with one ride or one moment, only with the day', () => {
        const day = days(6, 40);
        expect(dayLevel(day, at('09:00'))).toBe(dayLevel(day, at('12:30')));
        expect(dayLevel(day, at('00:30'))).toBe(dayLevel(day, at('20:00', '2026-12-22')));
        expect(dayLevel(day, at('00:30'))).toBeLessThan(dayLevel(day, at('09:00')));
    });

    it('counts the hours still to come, so a quiet morning does not hide a busy day', () => {
        const early = days(5, 5, at('09:00'));
        const points = [11, 13, 15, 17, 19].map((hour) => ({ at: at(`${hour}:00`), wait: 45 }));
        const known = { ...early, forecast: [{ id, points }] };
        expect(dayLevel(known, at('09:00'))).toBeGreaterThan(dayLevel(early, at('09:00')) + 0.2);
    });

    it('goes by the crowd level of the day where there is one', () => {
        const on = (date: string, level: number) => [{ date, level, low: level, high: level }];
        const level = (dl: number, dca: number) =>
            dayLevel(
                {
                    ...days(30, 30),
                    crowds: { dl: on('2026-12-23', dl), dca: on('2026-12-23', dca) },
                },
                END,
            );
        expect(level(10, 10)).toBeCloseTo(1);
        expect(level(1, 1)).toBeLessThan(0.3);
        expect(level(4, 8)).toBeCloseTo(level(6, 6));
        const other = { ...days(30, 30), crowds: { dl: on('2026-12-25', 1), dca: [] } };
        expect(dayLevel(other, END)).toBe(dayLevel(days(30, 30), END));
    });

    it('is empty rather than invented when nothing is known', () => {
        expect(parkedAt(undefined, END)).toBe(0);
        expect(parkedAt(days(20, 20), END + 48 * HOUR)).toBe(0);
    });
});

describe('the cars in the lots', () => {
    const bays = lotBays(RESORT);

    it('stand in many lots, inside their edges', () => {
        const { parking } = RESORT.surroundings;
        expect(bays.length).toBeGreaterThan(1500);
        const used = parking.filter((lot) => {
            const corners = points(lot);
            return bays.some(({ at: [x, , z] }) => contains(corners, x, z));
        });
        expect(used.length).toBeGreaterThan(12);
    });

    it("fill the Grand Californian's own lot, which lies inside the resort", () => {
        const lot = RESORT.parking.map(points).find((ring) => contains(ring, -42, 17)) ?? [];
        const parked = bays.filter(({ at: [x, , z] }) => contains(lot, x, z));
        expect(parked.length).toBeGreaterThan(40);
    });

    it('stand in rows that run and lean as the marks of each lot do', () => {
        const turnsIn = (x: number, z: number) => {
            const lot = RESORT.surroundings.parking
                .map(points)
                .find((ring) => contains(ring, x, z));
            const parked = bays.filter(({ at: [a, , b] }) => lot && contains(lot, a, b));
            return new Set(parked.map(({ turn }) => ((turn + 2 * Math.PI) % Math.PI).toFixed(2)));
        };
        expect(turnsIn(-57, -20)).toEqual(new Set(['1.57']));
        expect(turnsIn(-52, -83)).toEqual(new Set(['2.69']));
        // The largest lot's rows lean both ways by turns
        expect(turnsIn(-70, 45)).toEqual(new Set(['1.05', '2.09']));
    });

    it('leave the lot where the shuttle buses wait empty', () => {
        const lot = RESORT.surroundings.parking
            .map(points)
            .find((ring) => contains(ring, -68.5, -18));
        expect(lot).toBeDefined();
        expect(bays.filter(({ at: [x, , z] }) => lot && contains(lot, x, z))).toEqual([]);
    });

    it('keep off the paths and trees of the resort', () => {
        const paths = RESORT.paths.flatMap(segments);
        const trees = points(RESORT.trees);
        const blocked = bays.filter(
            ({ at: [x, , z] }) =>
                x > -44 &&
                (paths.some((path) => nearSegment(path, x, z, 0.38)) ||
                    trees.some((tree) => Math.hypot(tree.x - x, tree.y - z) < 0.29)),
        );
        expect(blocked).toEqual([]);
    });

    it('never stand in one another, in a building or in a tree', () => {
        const solids = RESORT.surroundings.buildings.map(({ outline }) => points(outline));
        const trees = surroundingTrees(RESORT);
        const cell = (x: number, z: number) => `${Math.floor(x)},${Math.floor(z)}`;
        const near = Map.groupBy(bays, ({ at: [x, , z] }) => cell(x, z));
        const touching = bays.filter((bay) => {
            const [x, , z] = bay.at;
            const [sin, cos] = [Math.sin(bay.turn), Math.cos(bay.turn)];
            return [-1, 0, 1].some((dx) =>
                [-1, 0, 1].some((dz) =>
                    near.get(cell(x + dx, z + dz))?.some((other) => {
                        const [a, , b] = other.at;
                        if (other === bay) return false;
                        const across = (a - x) * cos - (b - z) * sin;
                        const along = (a - x) * sin + (b - z) * cos;
                        return Math.abs(across) < BAY.wide * 0.78 && Math.abs(along) < 0.46;
                    }),
                ),
            );
        });
        expect(touching).toEqual([]);
        for (const {
            at: [x, , z],
        } of bays) {
            expect(solids.some((corners) => contains(corners, x, z))).toBe(false);
            expect(trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < 0.29)).toBe(false);
        }
    });

    it('have a roof and four sides, and no underside', () => {
        expect(parkedShape().getIndex()?.count).toBe(2 * 5 * 6);
    });

    it('come and go with the share that is taken', () => {
        const cars = createParkedCars(RESORT, createUniforms());
        const count = () =>
            cars.object.children.reduce(
                (sum, mesh) => sum + (mesh instanceof InstancedMesh ? mesh.count : 0),
                0,
            );
        cars.setShare(1);
        const full = count();
        cars.setShare(0.25);
        expect(count() / full).toBeCloseTo(0.25, 2);
        cars.setShare(0);
        expect(count()).toBe(0);
    });
});
