import { describe, expect, it } from 'vitest';

import { skyAt } from '../page/scene/astronomy';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// The usual allowance for refraction and the sun's own radius.
const HORIZON = -0.833;

// The Naval Observatory's times are in Pacific Standard Time, eight hours behind UTC.
const pst = (date: string, time: string) => Date.parse(`${date}T${time}:00-08:00`);

function crossing(from: number, to: number): number {
    let [low, high] = [from, to];
    const rising = skyAt(from).sun.altitude < HORIZON;
    while (high - low > 1000) {
        const middle = (low + high) / 2;
        if (skyAt(middle).sun.altitude < HORIZON === rising) low = middle;
        else high = middle;
    }
    return low;
}

const DAYS = [
    ['2026-03-20', '05:55', '18:03'],
    ['2026-06-21', '04:41', '19:06'],
    ['2026-12-23', '06:54', '16:48'],
] as const;

describe.each(DAYS)('skyAt on %s', (date, sunrise, sunset) => {
    const noon = pst(date, '12:00');

    it('rises within two minutes of the Naval Observatory time', () => {
        const at = crossing(noon - 12 * HOUR, noon);
        expect(Math.abs(at - pst(date, sunrise))).toBeLessThanOrEqual(2 * MINUTE);
    });

    it('sets within two minutes of the Naval Observatory time', () => {
        const at = crossing(noon, noon + 12 * HOUR);
        expect(Math.abs(at - pst(date, sunset))).toBeLessThanOrEqual(2 * MINUTE);
    });

    it('puts the morning sun in the east', () => {
        expect(skyAt(pst(date, '08:00')).sun.direction[0]).toBeGreaterThan(0);
    });

    it('puts the midday sun in the south', () => {
        expect(skyAt(noon).sun.direction[2]).toBeGreaterThan(0);
    });
});

describe('skyAt', () => {
    it('gives directions of length one', () => {
        const { sun, moon } = skyAt(pst('2026-12-23', '12:00'));
        expect(Math.hypot(...sun.direction)).toBeCloseTo(1, 10);
        expect(Math.hypot(...moon.direction)).toBeCloseTo(1, 10);
    });

    it('shows a full moon on December 24, 2026', () => {
        expect(skyAt(Date.parse('2026-12-24T01:28:00Z')).moon.lit).toBeGreaterThan(0.99);
    });

    it('shows a new moon on December 9, 2026', () => {
        expect(skyAt(Date.parse('2026-12-09T00:52:00Z')).moon.lit).toBeLessThan(0.01);
    });
});
