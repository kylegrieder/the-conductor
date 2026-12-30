import { describe, expect, it } from 'vitest';

import { nearRides, pullOf } from '../page/scene/crowd-pull';
import { clearWalks } from '../page/scene/crowd-plan';
import { createRandom } from '../page/scene/random';
import { createTrips, legLength, STOPS, tripLength } from '../page/scene/trips';
import { createWalkways } from '../page/scene/walkways';
import { RESORT } from './map-fixture';

const ways = createWalkways(RESORT, () => 1);
const clear = clearWalks(RESORT);
const trips = createTrips(ways, clear, createRandom(4), 400);

describe('walkways', () => {
    it('join most of each park into one network', () => {
        const seen = new Set<number>();
        const sizes = ways.at.map((_, first) => {
            const waiting = [first];
            let size = 0;
            for (let here = waiting.pop(); here !== undefined; here = waiting.pop()) {
                if (seen.has(here)) continue;
                seen.add(here);
                size++;
                waiting.push(...(ways.links[here] ?? []).map(({ to }) => to));
            }
            return size;
        });
        const [first = 0, second = 0] = sizes.toSorted((a, b) => b - a);
        expect((first + second) / ways.at.length).toBeGreaterThan(0.85);
    });

    it('can be walked both ways', () => {
        const oneWay = ways.links.flatMap((links, from) =>
            links.filter(({ to }) => !ways.links[to]?.some((back) => back.to === from)),
        );
        expect(oneWay).toEqual([]);
    });
});

describe('trips', () => {
    it('carry on from one leg to the next, without a jump', () => {
        const jumps = trips.filter((trip) =>
            trip.some((leg, i) => i > 0 && leg.from !== trip[i - 1]?.to),
        );
        expect(jumps).toEqual([]);
    });

    it('fit their stops and go somewhere', () => {
        expect(trips.every((trip) => trip.length < STOPS)).toBe(true);
        expect(trips.filter((trip) => tripLength(trip) < 2.4).length).toBeLessThan(4);
        const mean = trips.reduce((sum, trip) => sum + tripLength(trip), 0) / trips.length;
        expect(mean).toBeGreaterThan(8);
    });

    it('stay clear of everything on every leg', () => {
        const blocked = trips.flat().filter(({ from, to, under }) => !clear(from, to, under));
        expect(blocked).toEqual([]);
    });

    it('seldom turn straight back', () => {
        // One crowd alone may turn back a percent more or less often than most do
        const many = Array.from({ length: 24 }, (_, i) =>
            createTrips(ways, clear, createRandom(i + 1), 400),
        ).flat();
        const turns = many.flatMap((trip) =>
            trip.slice(1).map((leg, i) => {
                const before = trip[i] ?? leg;
                const dot =
                    (leg.to[0] - leg.from[0]) * (before.to[0] - before.from[0]) +
                    (leg.to[1] - leg.from[1]) * (before.to[1] - before.from[1]);
                return dot / (legLength(leg) * legLength(before));
            }),
        );
        expect(turns.filter((turn) => turn < -0.9).length / turns.length).toBeLessThan(0.085);
    });
});

describe('how rides draw the crowd', () => {
    const [busy, quiet] = [
        { id: 'busy', x: 0, z: 0 },
        { id: 'quiet', x: 30, z: 0 },
    ] as const;
    const map = { rides: [busy, quiet] };
    const looks = [
        { id: 'busy', kind: 'wait', minutes: 80 },
        { id: 'quiet', kind: 'wait', minutes: 5 },
    ] as const;

    it('gathers more guests beside a long wait than a short one', () => {
        const pull = pullOf(looks);
        const [beside, away] = [pull(nearRides(map, 1, 0)), pull(nearRides(map, 29, 0))];
        expect(beside).toBeGreaterThan(away * 1.8);
        expect(away).toBeGreaterThan(0.4);
    });

    it('counts a closed ride as no draw, and changes nothing before the waits are known', () => {
        const near = nearRides(map, 1, 0);
        const closed = pullOf([{ id: 'busy', kind: 'closed' }, looks[1]]);
        expect(closed(near)).toBeLessThan(pullOf(looks)(near));
        expect(pullOf([])(near)).toBe(1);
    });
});
