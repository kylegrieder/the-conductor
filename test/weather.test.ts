import { describe, expect, it } from 'vitest';

import type { WeatherHour } from '../shared/contract';
import { weatherAt, weatherText } from '../shared/weather';

const HOUR = 3_600_000;
const NOON = Date.parse('2026-12-29T20:00:00Z');
// Each hour's rain is what fell during the hour before it.
const day = (rain: readonly number[], cloud = 100): WeatherHour[] =>
    rain.map((rainMm, i) => ({ at: NOON + i * HOUR, tempF: 57, cloud, rainMm }));

describe('weatherAt', () => {
    it('knows nothing without any hours', () => {
        expect(weatherAt([], NOON)).toEqual({ cloud: 0, rain: 0, wet: 0 });
    });

    it('rains during the hour before the one that reports it', () => {
        const hours = day([0, 0, 3, 0, 0]);
        expect(weatherAt(hours, NOON + 1.5 * HOUR).rain).toBeGreaterThan(0.5);
        expect(weatherAt(hours, NOON + 0.4 * HOUR).rain).toBe(0);
        expect(weatherAt(hours, NOON + 2.6 * HOUR).rain).toBe(0);
    });

    it('rains harder the more there is, and never beyond full', () => {
        const [drizzle, rain, storm] = [0.4, 3, 40].map(
            (mm) => weatherAt(day([mm, mm, mm]), NOON + HOUR).rain,
        );
        expect(drizzle).toBeGreaterThan(0.1);
        expect(rain).toBeGreaterThan(drizzle ?? 1);
        expect(storm).toBe(1);
    });

    it('takes a trace too small to feel as dry', () => {
        expect(weatherAt(day([0.05, 0.05, 0.05]), NOON + HOUR).rain).toBe(0);
    });

    it('keeps the ground wet for a while after the rain, then lets it dry', () => {
        const hours = day([0, 4, 4, 0, 0, 0, 0, 0]);
        expect(weatherAt(hours, NOON + 1.5 * HOUR).wet).toBe(1);
        const after = weatherAt(hours, NOON + 3 * HOUR);
        expect(after.rain).toBe(0);
        expect(after.wet).toBeGreaterThan(0.2);
        expect(after.wet).toBeLessThan(1);
        expect(weatherAt(hours, NOON + 5 * HOUR).wet).toBe(0);
    });

    it('never rains, nor says so, in an hour that was measured as dry', () => {
        const hours = day([0, 0, 5, 0, 0]);
        for (const minutes of [35, 50, 59, 121, 130, 150]) {
            const at = NOON + (minutes / 60) * HOUR;
            expect(weatherAt(hours, at).rain).toBe(0);
            expect(weatherText(hours, at)).toBe('57°F, cloudy');
        }
    });

    it('starts and stops without a jump', () => {
        const hours = day([0, 0, 0.2, 6, 0, 0]);
        const rain = Array.from(
            { length: 301 },
            (_, minute) => weatherAt(hours, NOON + (minute / 60) * HOUR).rain,
        );
        const jumps = rain.slice(1).map((now, i) => Math.abs(now - (rain[i] ?? 0)));
        expect(Math.max(...rain)).toBeGreaterThan(0.5);
        expect(Math.max(...jumps)).toBeLessThan(0.1);
    });

    it('invents no rain beyond the hours it was given', () => {
        expect(weatherAt(day([5, 5]), NOON + 5 * HOUR).rain).toBe(0);
        expect(weatherAt(day([5, 5]), NOON - 5 * HOUR).rain).toBe(0);
    });

    it('lets clouds gather between one hour and the next', () => {
        const hours = [...day([0], 20), { at: NOON + HOUR, tempF: 60, cloud: 80, rainMm: 0 }];
        expect(weatherAt(hours, NOON + HOUR / 2).cloud).toBeCloseTo(0.5);
        expect(weatherAt(hours, NOON + 1.9 * HOUR).cloud).toBeCloseTo(0.8);
        expect(weatherAt(hours, NOON + 9 * HOUR).cloud).toBe(0);
    });
});

describe('weatherText', () => {
    it.each([
        [0, 5, '57°F, clear'],
        [0, 50, '57°F, partly cloudy'],
        [0, 90, '57°F, cloudy'],
        [0.4, 100, '57°F, light rain'],
        [4, 100, '57°F, rain'],
        [12, 100, '57°F, heavy rain'],
    ])('says %d mm under %d%% cloud in words', (mm, cloud, text) => {
        expect(weatherText(day([mm, mm, mm], cloud), NOON + HOUR)).toBe(text);
    });

    it('says nothing about a time nobody has told of', () => {
        expect(weatherText(day([0, 0]), NOON + 5 * HOUR)).toBe('');
        expect(weatherText([], NOON)).toBe('');
    });
});
