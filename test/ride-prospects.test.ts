import { describe, expect, it } from 'vitest';

import { hourName, laneRow, outlookOf, recordOf } from '../page/ride-prospects';
import { NO_RIDE_DATA, type RideData } from '../shared/ride-data';
import { RIDES } from '../shared/rides';

const NOW = Date.parse('2026-12-28T20:30:00Z'); // 12:30 pm
const MINUTE = 60_000;
const ride = RIDES.find(({ park }) => park === 'dl');
const ID = ride?.id ?? '';
const hours = (...waits: [number, number][]) => waits.map(([hour, wait]) => ({ hour, wait }));
const TODAY = hours([8, 5], [12, 50], [13, 60], [14, 40], [22, 25]);
const TOMORROW = hours([8, 15], [9, 30]);

const withDays = (now = NOW): RideData => ({
    ...NO_RIDE_DATA,
    records: {
        [ID]: {
            at: now,
            days: [
                { date: '2026-12-28', hours: TODAY },
                { date: '2026-12-29', hours: TOMORROW },
            ],
            downTo: '2026-12-28',
            down: [0, 30, 5],
        },
    },
});

describe('the best time to ride', () => {
    it('leaves out the hours that have gone', () => {
        const outlook = outlookOf(withDays(), ID, NOW);
        expect(outlook).toMatchObject({
            day: 'today',
            best: { hour: 22, wait: 25 },
            worst: { hour: 13, wait: 60 },
            next: { hour: 8, wait: 15 },
        });
        expect(outlook?.hours[0]?.hour).toBe(12);
    });

    it('moves on to tomorrow when little of today is left', () => {
        const late = NOW + 9.75 * 60 * MINUTE;
        expect(outlookOf(withDays(), ID, late)).toMatchObject({
            day: 'tomorrow',
            best: { hour: 8 },
        });
    });

    it('uses yesterday’s reading of tomorrow once that day has come', () => {
        const morning = NOW + 20 * 60 * MINUTE;
        expect(outlookOf(withDays(), ID, morning)).toMatchObject({
            day: 'today',
            best: { hour: 8, wait: 15 },
        });
    });

    it('says nothing where nothing is known', () => {
        expect(outlookOf(undefined, ID, NOW)).toBeUndefined();
        expect(outlookOf(withDays(), 'a hotel', NOW)).toBeUndefined();
    });

    it('names midnight and noon', () => {
        expect([0, 9, 12, 23, 24].map(hourName)).toEqual([
            '12 am',
            '9 am',
            '12 pm',
            '11 pm',
            '12 am',
        ]);
    });
});

describe('the record of a ride', () => {
    it('gives each day its date', () => {
        expect(recordOf(withDays(), ID)?.days).toEqual([
            { date: '2026-12-26', minutes: 0 },
            { date: '2026-12-27', minutes: 30 },
            { date: '2026-12-28', minutes: 5 },
        ]);
        expect(recordOf(NO_RIDE_DATA, ID)).toBeUndefined();
    });
});

describe('the Lightning Lane row', () => {
    const lanes = (lane: object): RideData => ({
        ...NO_RIDE_DATA,
        lanes: { dl: { at: NOW, multiPassPrice: 41, rides: { [ID]: lane as never } } },
    });

    it('gives the time to return and what it costs', () => {
        const multi = lanes({ kind: 'multi', returnAt: Date.parse('2026-12-29T00:00:00Z') });
        expect(laneRow(multi, ID, NOW)).toEqual([
            ['Lightning Lane now', 'Return at 4:00 pm'],
            ['Part of Multi Pass', '$41'],
        ]);
        expect(laneRow(lanes({ kind: 'single', price: 29 }), ID, NOW)).toEqual([
            ['Lightning Lane now', 'Gone for today'],
            ['Sold alone, as a Single Pass', '$29'],
        ]);
    });

    it('is left out when it is old, or there is none', () => {
        const multi = lanes({ kind: 'multi' });
        expect(laneRow(multi, ID, NOW + 21 * MINUTE)).toEqual([]);
        expect(laneRow(multi, 'other', NOW)).toEqual([]);
    });
});
