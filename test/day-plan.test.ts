import { describe, expect, it } from 'vitest';

import { planDay, type PlanRide } from '../shared/day-plan';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NINE = Date.parse('2026-12-29T17:00:00Z');

const ride = (
    id: string,
    waits: (hour: number) => number | undefined,
    land = 'Fantasyland',
    park: PlanRide['park'] = 'dl',
): PlanRide => ({ id, park, land, waitAt: (at) => waits((at - NINE) / HOUR) });
const names = (plan: ReturnType<typeof planDay>) => plan.stops.map((stop) => stop.ride);

describe('a plan for the day', () => {
    it('rides first whatever will get busy, whichever order it was asked in', () => {
        const rises = ride('rises', (hour) => (hour < 0.5 ? 10 : 90));
        const steady = ride('steady', () => 30);
        expect(names(planDay([steady, rises], NINE))).toEqual(['rises', 'steady']);
        expect(names(planDay([rises, steady], NINE))).toEqual(['rises', 'steady']);
    });

    it('allows time to wait, ride and walk before the next line', () => {
        const plan = planDay([ride('a', () => 20), ride('b', () => 20)], NINE);
        expect(plan.stops.map(({ at }) => (at - NINE) / MINUTE)).toEqual([0, 35]);
        expect((plan.end - NINE) / MINUTE).toBe(65);
    });

    it('stays in one park before walking over to the other', () => {
        const all = [
            ride('a', () => 10),
            ride('b', () => 10, 'Cars Land', 'dca'),
            ride('c', () => 10),
            ride('d', () => 10, 'Cars Land', 'dca'),
        ];
        const order = names(planDay(all, NINE));
        expect([
            ['a', 'c', 'b', 'd'],
            ['b', 'd', 'a', 'c'],
        ]).toContainEqual(order);
    });

    it('leaves out what does not run, or does not fit before the end', () => {
        const shut = ride('shut', () => undefined);
        const long = ride('long', () => 200);
        const plan = planDay([shut, long, ride('a', () => 10)], NINE, NINE + 2 * HOUR);
        expect(names(plan)).toEqual(['a']);
        expect(plan.left).toEqual(['shut', 'long']);
    });

    it('waits for a ride to run again rather than leaving it out', () => {
        const pauses: PlanRide = {
            ...ride('pauses', (hour) => (hour < 0.1 || hour >= 3 ? 10 : undefined)),
            nextAt: (at) => (at < NINE + 3 * HOUR ? NINE + 3 * HOUR : undefined),
        };
        const early = ride('early', (hour) => (hour < 0.1 ? 10 : undefined));
        const plan = planDay([early, pauses], NINE, NINE + 5 * HOUR);
        expect(plan.stops.map(({ at }) => (at - NINE) / HOUR)).toEqual([0, 3]);
        expect(planDay([early, pauses], NINE, NINE + 2 * HOUR).left).toHaveLength(1);
    });

    it('joins a line once it has dropped, when that is over sooner', () => {
        const nextAt = (at: number) => NINE + (Math.floor((at - NINE) / HOUR) + 1) * HOUR;
        const drops = { ...ride('drops', (hour) => (hour < 1 ? 120 : 5)), nextAt };
        const short = { ...ride('short', () => 5), nextAt };
        const plan = planDay([drops, short], NINE, NINE + 1.5 * HOUR);
        expect(names(plan)).toEqual(['short', 'drops']);
        expect((plan.stops[1]?.at ?? 0) - NINE).toBe(HOUR);
    });

    it('plans the most rides it can hold in a blink', () => {
        const nextAt = (at: number) => {
            const next = Math.floor((at - NINE) / HOUR) + 1;
            return next < 15 ? NINE + next * HOUR : undefined;
        };
        const eight = Array.from({ length: 8 }, (_, i) => ({
            ...ride(`r${i}`, (hour) => 10 + ((i * 13 + Math.floor(hour) * 7) % 50)),
            nextAt,
        }));
        const before = performance.now();
        expect(planDay(eight, NINE).stops).toHaveLength(8);
        expect(performance.now() - before).toBeLessThan(1000);
    });
});
