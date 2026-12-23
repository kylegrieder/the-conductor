import { describe, expect, it } from 'vitest';

import { buildSeries, extendSpans, hasGap, subtractSpans } from '../functions/src/series';
import { NOT_OBSERVED, STEP_MS } from '../shared/contract';

const MINUTE = 60_000;
const end = Date.parse('2026-12-23T20:00:00Z');
const all = [{ from: end - 90_000_000, to: end }];
const at = (minutesAgo: number, value: number): readonly [number, number] => [
    end - minutesAgo * MINUTE,
    value,
];

describe('buildSeries', () => {
    it('always returns 289 samples ending with the latest reading', () => {
        const series = buildSeries([at(2000, 10), at(3, 25)], all, end);
        expect(series).toHaveLength(289);
        expect(series[0]).toBe(10);
        expect(series[288]).toBe(25);
    });

    it('does not stretch a wait across a gap', () => {
        const spans = [
            { from: end - 90_000_000, to: end - 7_200_000 },
            { from: end, to: end },
        ];
        const series = buildSeries([at(1000, 40), at(0, 20)], spans, end);
        expect(series[264]).toBe(40);
        expect(series.slice(265, 288).every((value) => value === NOT_OBSERVED)).toBe(true);
        expect(series[288]).toBe(20);
    });

    it('marks time before the first reading as not observed', () => {
        expect(buildSeries([at(10, 5)], all, end)[0]).toBe(NOT_OBSERVED);
    });

    it('gives a ride with no readings no data', () => {
        expect(buildSeries([], all, end)).toEqual(Array(289).fill(NOT_OBSERVED));
    });

    it('keeps 289 samples on the night the clocks change', () => {
        const night = Date.parse('2026-11-01T18:00:00Z');
        const from = night - 100_000_000;
        expect(buildSeries([[from, 5]], [{ from, to: night }], night)).toEqual(Array(289).fill(5));
    });
});

describe('extendSpans', () => {
    it('continues a span after exactly 15 minutes', () => {
        expect(extendSpans([{ from: 0, to: 1000 }], 901_000)).toEqual([{ from: 0, to: 901_000 }]);
    });

    it('starts a new span after more than 15 minutes', () => {
        expect(extendSpans([{ from: 0, to: 1000 }], 901_001)).toEqual([
            { from: 0, to: 1000 },
            { from: 901_001, to: 901_001 },
        ]);
    });
});

describe('subtractSpans', () => {
    it('cuts holes out of a stretch', () => {
        const holes = [
            { from: 20, to: 30 },
            { from: 90, to: 120 },
        ];
        expect(subtractSpans({ from: 0, to: 100 }, holes)).toEqual([
            { from: 0, to: 20 },
            { from: 30, to: 90 },
        ]);
    });

    it('returns nothing when a hole covers the stretch', () => {
        expect(subtractSpans({ from: 10, to: 20 }, [{ from: 0, to: 50 }])).toEqual([]);
    });
});

describe('hasGap', () => {
    it('is false when the whole window was watched', () => {
        expect(hasGap(all, end - 288 * STEP_MS, end)).toBe(false);
    });

    it('is true for a hole, a late start or nothing at all', () => {
        const start = end - 288 * STEP_MS;
        const hole = [
            { from: start, to: end - 7_200_000 },
            { from: end - 3_600_000, to: end },
        ];
        expect(hasGap(hole, start, end)).toBe(true);
        expect(hasGap([{ from: start + 1_200_000, to: end }], start, end)).toBe(true);
        expect(hasGap([], start, end)).toBe(true);
    });
});
