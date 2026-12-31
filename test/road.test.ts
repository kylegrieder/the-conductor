import { describe, expect, it } from 'vitest';

import { createRoad } from '../page/scene/road';
import { STEP_MS } from '../shared/contract';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;
// Clear roads for most of the day, then half the pace for the last hour.
const slowed = flatSeries(30, 60).map((mph, i) => (i >= 276 ? 30 : mph));
const snapshot = makeSnapshot({ traffic: slowed });

describe('how far the traffic has gone', () => {
    it('is the same whenever a moment is shown again, whatever the pace elsewhere', () => {
        const road = createRoad();
        const clear = road.gone(snapshot, NOW - 5 * HOUR);
        const jammed = road.gone(snapshot, NOW - HOUR / 2);
        expect(road.gone(snapshot, NOW - 5 * HOUR)).toBe(clear);
        expect(road.gone(snapshot, NOW - HOUR / 2)).toBe(jammed);
        expect(createRoad().gone(snapshot, NOW - 5 * HOUR)).toBe(clear);
    });

    it('keeps to the pace that was measured', () => {
        const road = createRoad();
        const between = (from: number, to: number) =>
            road.gone(snapshot, to) - road.gone(snapshot, from);
        expect(between(NOW - 5 * HOUR, NOW - 4 * HOUR)).toBeCloseTo(3600);
        expect(between(NOW - HOUR, NOW)).toBeCloseTo(1800);
        expect(between(NOW - 1.5 * HOUR, NOW - HOUR / 2)).toBeCloseTo(2625);
        expect(between(NOW, NOW + 60_000)).toBeCloseTo(30);
        expect(between(NOW - 20 * HOUR, NOW - 19 * HOUR)).toBeCloseTo(3600);
    });

    it('goes at the pace of a clear road where nothing was measured', () => {
        const road = createRoad();
        const empty = makeSnapshot();
        expect(road.gone(empty, NOW) - road.gone(empty, NOW - HOUR)).toBeCloseTo(3600);
        expect(road.gone(undefined, NOW) - road.gone(undefined, NOW - HOUR)).toBeCloseTo(3600);
        const gap = makeSnapshot({ traffic: flatSeries(-1) });
        expect(road.gone(gap, NOW) - road.gone(gap, NOW - HOUR)).toBeCloseTo(3600);
        expect(
            road.gone(snapshot, NOW + 3 * HOUR) - road.gone(snapshot, NOW + 2 * HOUR),
        ).toBeCloseTo(3600);
    });

    it('moves no car aside when a new measurement comes in', () => {
        const road = createRoad();
        const at = NOW + STEP_MS;
        const before = road.gone(snapshot, at);
        const next = makeSnapshot({ end: at, traffic: [...slowed.slice(1), 60] });
        expect(road.gone(next, at + 20)).toBeCloseTo(before + 0.02);
        const correction = makeSnapshot({ end: at, traffic: flatSeries(60) });
        expect(road.gone(correction, at + 40)).toBeCloseTo(before + 0.04);
        expect(road.gone(correction, at - HOUR)).toBe(createRoad().gone(correction, at - HOUR));
    });
});
