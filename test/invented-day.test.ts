import { describe, expect, it } from 'vitest';

import { lookLabel, parkNow } from '../shared/park-now';
import { rideRows } from '../shared/ride-rows';
import { SAMPLES, STEP_MS } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { inventedDay } from '../tools/invented-day';

const afternoon = Date.parse('2026-12-23T14:02:00-08:00');
const smallHours = Date.parse('2026-12-23T03:00:00-08:00');

describe('inventedDay', () => {
    it('covers every ride and every kind of look', () => {
        const day = inventedDay(afternoon);
        expect(day.rides.map((ride) => ride.id).sort()).toEqual(
            RIDES.map((ride) => ride.id).sort(),
        );
        expect(day.rides).toHaveLength(56);
        expect(day.rides.every((ride) => ride.series.length === SAMPLES)).toBe(true);

        const labels = parkNow(day, afternoon).rides.map(lookLabel);
        for (const label of ['walk on', 'down', 'open', 'closed']) expect(labels).toContain(label);
        expect(labels.some((label) => label.endsWith(' min'))).toBe(true);

        const night = parkNow(inventedDay(smallHours), smallHours);
        expect(night.rides.every((ride) => ride.kind === 'closed')).toBe(true);
    });

    it('ends at the latest five-minute step and is fresh', () => {
        const day = inventedDay(afternoon);
        expect(day.updatedAt).toBe(afternoon);
        expect(day.end % STEP_MS).toBe(0);
        expect(afternoon - day.end).toBeLessThan(STEP_MS);
    });

    it('has weather around now and a forecast for the table', () => {
        const day = inventedDay(afternoon);
        expect(day.weather.some((hour) => Math.abs(hour.at - afternoon) <= 1_800_000)).toBe(true);
        expect(rideRows(day, afternoon).some((row) => row.next !== 'No forecast')).toBe(true);
    });
});
