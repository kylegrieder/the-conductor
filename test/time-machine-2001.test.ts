import { describe, expect, it } from 'vitest';

import { FACTS } from '../page/2001/facts';
import { asOf2001, oldRailroad, TIMON } from '../page/2001/map-2001';
import { momentAt } from '../page/2001/opening-day';
import { SOLID } from '../page/2001/solid';
import { SPOTS } from '../page/2001/views';
import { inCarsLand, inGalaxy } from '../page/2001/regions';
import { unpackMap } from '../page/map/packed-map';
import resort from '../page/map/resort.json';
import type { Flat, ResortMap } from '../page/map/types';
import { planCrowd } from '../page/scene/crowd-plan';
import { contains, points, segments } from '../page/scene/outline';

const today = unpackMap<ResortMap>(resort);
const then = asOf2001(today);
const middle = (outline: Flat) => {
    const all = points(outline);
    const sum = all.reduce((total, at) => total.add(at));
    return sum.divideScalar(all.length);
};

describe('the map of 2001', () => {
    it('has nothing built on Galaxy’s Edge or Cars Land', () => {
        // All but the ranch, which stood where Galaxy’s Edge was built
        const kept = then.buildings.filter((each) => !SOLID.includes(each));
        for (const { outline } of kept) {
            const { x, y } = middle(outline);
            expect(inGalaxy(x, y) || inCarsLand(x, y)).toBe(false);
        }
        expect(then.buildings.length).toBeLessThan(today.buildings.length);
        const kinds = then.props.map(({ kind }) => kind);
        for (const kind of ['falcon', 'carthay', 'courthouse', 'cone'])
            expect(kinds).not.toContain(kind);
        for (const kind of ['zephyr', 'observatron', 'carrousel', 'mansion'])
            expect(kinds).toContain(kind);
    });

    it('parks cars where Cars Land is', () => {
        expect(then.parking).toContain(TIMON);
        expect(inCarsLand(8, 38)).toBe(true);
    });

    it('runs the railroad in one closed loop round a longer river', () => {
        const line = points(oldRailroad(today.railroad));
        expect(line[0]?.distanceTo(line.at(-1) ?? line[0])).toBe(0);
        const longest = Math.max(...segments(then.railroad).map(([a, b]) => a.distanceTo(b)));
        expect(longest).toBeLessThan(
            Math.max(8, ...segments(today.railroad).map(([a, b]) => a.distanceTo(b))) + 0.01,
        );
        const loop = line.slice(0, -1);
        for (const [x, z] of [
            [-26, -53.5],
            [0, -47],
            [-20, -20],
            [20, -30],
        ] as const)
            expect(contains(loop, x, z), `${x}, ${z}`).toBe(true);
        // Toontown and the theatre lie beyond it
        expect(contains(loop, -1, -60)).toBe(false);
        const river = then.water.map(({ outline }) => points(outline));
        expect(river.some((shore) => contains(shore, -26, -53.5))).toBe(true);
        expect(today.water.some(({ outline }) => contains(points(outline), -24, -53.8))).toBe(
            false,
        );
    });

    it('leaves today’s map as it was', () => {
        expect(today).toEqual(unpackMap<ResortMap>(resort));
    });
});

describe('the opening day of 2001', () => {
    it('is 8 February in Anaheim', () => {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles',
            dateStyle: 'short',
            timeStyle: 'short',
        });
        expect(parts.format(momentAt(0)).replace(/\s/g, ' ')).toBe('2/8/01, 12:00 AM');
    });
});

describe('the cards of 2001', () => {
    it('are complete, and each has a place on the map', () => {
        expect(Object.keys(SPOTS).toSorted()).toEqual(FACTS.map(({ id }) => id).toSorted());
        for (const { name, was, now, opened, closed } of FACTS)
            for (const words of [name, was, now, opened, closed]) expect(words).not.toBe('');
    });

    it('hold nothing that opened after the day shown, or had gone before the park shut it', () => {
        for (const { name, opened, closed } of FACTS) {
            const year = Number(/\d{4}/.exec(opened)?.[0]);
            expect(year, name).toBeLessThanOrEqual(2001);
            const last = Number(/\d{4}/.exec(closed)?.[0] ?? 2001);
            expect(last, name).toBeGreaterThanOrEqual(1998);
        }
    });
});

describe('the models of 2001', () => {
    it('have no tree growing through them', () => {
        const trees = [...points(then.trees), ...points(then.surveyedTrees)];
        for (const { outline } of SOLID) {
            const shape = points(outline);
            const inside = trees.filter(({ x, y }) => contains(shape, x, y));
            expect(inside, `${outline.slice(0, 2).join(', ')}`).toEqual([]);
        }
    });

    it('have no guest standing in their walls', () => {
        const { guests, stops } = planCrowd(then, 13, 3000);
        expect(guests.length).toBeGreaterThan(2000);
        const shapes = SOLID.map(({ outline }) => points(outline));
        const inside = stops
            .flat()
            .filter(({ spot: [x, z] }) => shapes.some((shape) => contains(shape, x, z)));
        expect(inside).toEqual([]);
    });
});
