import { describe, expect, it } from 'vitest';

import { busiestHour, freshness, rideRows } from '../shared/ride-rows';
import { CLOSED, DOWN, NOT_OBSERVED, OPEN_NO_WAIT } from '../shared/contract';
import { RIDES, type Ride } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;
const MINUTE = 60_000;

function ride(name: string): Ride {
    const found = RIDES.find((entry) => entry.name === name);
    if (!found) throw new Error(`Unknown ride ${name}`);
    return found;
}

const thunder = ride('Big Thunder Mountain');
const jungle = ride('Jungle Cruise');
const autopia = ride('Autopia');

function rowFor(series: number[]) {
    const [row] = rideRows(makeSnapshot({ rides: [{ id: thunder.id, series }] }));
    return row;
}

describe('rideRows', () => {
    it.each([
        [35, '35 min'],
        [0, 'Walk on'],
        [DOWN, 'Down'],
        [CLOSED, 'Closed'],
        [OPEN_NO_WAIT, 'Open'],
        [NOT_OBSERVED, 'No data'],
        [Number.NaN, 'No data'],
    ])('words a current sample of %s as %s', (sample, text) => {
        expect(rowFor(flatSeries(sample))?.now).toBe(text);
    });

    it('names the ride and its park', () => {
        expect(rowFor(flatSeries(5))).toMatchObject({ name: thunder.name, park: 'Disneyland' });
    });

    it('shows the highest wait in the series', () => {
        expect(rowFor(flatSeries(CLOSED, 80))?.high).toBe('80 min');
    });

    it('shows a dash when the series has no wait', () => {
        expect(rowFor(flatSeries(CLOSED, DOWN))?.high).toBe('–');
    });

    it('shows no data for an empty series', () => {
        expect(rowFor([])).toMatchObject({ now: 'No data', high: '–', next: 'No forecast' });
    });

    it('shows the next forecast hour in Los Angeles time', () => {
        const snapshot = makeSnapshot({
            rides: [{ id: thunder.id, series: flatSeries(5) }],
            forecast: [
                {
                    id: thunder.id,
                    points: [
                        { at: NOW + 3 * HOUR, wait: 50 },
                        { at: NOW, wait: 10 },
                        { at: NOW + 2 * HOUR, wait: 30 },
                    ],
                },
            ],
        });
        expect(rideRows(snapshot)[0]?.next).toBe('4 pm: 30 min');
    });

    it('drops forecast hours that have passed by the given time', () => {
        const snapshot = makeSnapshot({
            rides: [{ id: thunder.id, series: flatSeries(5) }],
            forecast: [{ id: thunder.id, points: [{ at: NOW + HOUR, wait: 30 }] }],
        });
        expect(rideRows(snapshot, NOW + 2 * HOUR)[0]?.next).toBe('No forecast');
    });

    it("ignores tomorrow's forecast", () => {
        const snapshot = makeSnapshot({
            rides: [{ id: thunder.id, series: flatSeries(5) }],
            forecast: [{ id: thunder.id, points: [{ at: NOW + 20 * HOUR, wait: 30 }] }],
        });
        expect(rideRows(snapshot)[0]?.next).toBe('No forecast');
        expect(busiestHour(snapshot)).toBeNull();
    });

    it('has no forecast text after closing', () => {
        const snapshot = makeSnapshot({
            rides: [{ id: thunder.id, series: flatSeries(CLOSED) }],
            forecast: [],
        });
        expect(rideRows(snapshot).every((row) => row.next === 'No forecast')).toBe(true);
        expect(busiestHour(snapshot)).toBeNull();
    });

    it('sorts by current wait, then by name', () => {
        const snapshot = makeSnapshot({
            rides: [
                { id: autopia.id, series: flatSeries(CLOSED) },
                { id: jungle.id, series: flatSeries(20) },
                { id: thunder.id, series: flatSeries(20) },
                { id: ride('Astro Orbitor').id, series: flatSeries(0) },
            ],
        });
        expect(rideRows(snapshot).map((row) => row.name)).toEqual([
            thunder.name,
            jungle.name,
            'Astro Orbitor',
            autopia.name,
        ]);
    });

    it('skips a ride it does not know', () => {
        const snapshot = makeSnapshot({ rides: [{ id: 'unknown', series: flatSeries(5) }] });
        expect(rideRows(snapshot)).toEqual([]);
    });
});

describe('freshness', () => {
    it.each([
        [0, 'Updated just now'],
        [MINUTE - 1, 'Updated just now'],
        [-5 * MINUTE, 'Updated just now'],
        [3 * MINUTE, 'Updated 3 min ago'],
        [15 * MINUTE, 'Updated 15 min ago'],
        [15 * MINUTE + 1, 'Data from 15 min ago'],
        [40 * MINUTE, 'Data from 40 min ago'],
        [120 * MINUTE, 'Data from 120 min ago'],
        [120 * MINUTE + 1, 'Live data is unavailable'],
    ])('words an age of %s ms as %s', (age, text) => {
        expect(freshness(NOW - age, NOW)).toBe(text);
    });

    it('calls a missing timestamp unavailable', () => {
        expect(freshness(Number.NaN, NOW)).toBe('Live data is unavailable');
    });
});

describe('busiestHour', () => {
    it('picks the hour with the highest average wait', () => {
        const snapshot = makeSnapshot({
            forecast: [
                {
                    id: thunder.id,
                    points: [
                        { at: NOW + HOUR, wait: 60 },
                        { at: NOW + 2 * HOUR, wait: 50 },
                    ],
                },
                {
                    id: jungle.id,
                    points: [
                        { at: NOW + HOUR, wait: 10 },
                        { at: NOW + 2 * HOUR, wait: 50 },
                    ],
                },
            ],
        });
        expect(busiestHour(snapshot)).toBe('Busiest hour left today: 4 pm');
    });

    it('ignores rides it does not know', () => {
        const snapshot = makeSnapshot({
            forecast: [{ id: 'unknown', points: [{ at: NOW + HOUR, wait: 60 }] }],
        });
        expect(busiestHour(snapshot)).toBeNull();
    });
});

describe('old and late-night data', () => {
    const HOUR = 3_600_000;
    const id = RIDES[0]?.id ?? '';

    it('does not show a wait from over two hours ago as now', () => {
        const snapshot = makeSnapshot({ rides: [{ id, series: flatSeries(45) }] });
        expect(rideRows(snapshot, NOW + 2 * HOUR)[0]?.now).toBe('45 min');
        expect(rideRows(snapshot, NOW + 2 * HOUR + 1)[0]).toMatchObject({
            now: 'No data',
            high: '45 min',
        });
    });

    it('shows a forecast after midnight on a late night', () => {
        const late = NOW + 9.5 * HOUR;
        const snapshot = makeSnapshot({
            updatedAt: late,
            rides: [{ id, series: flatSeries(45) }],
            forecast: [{ id, points: [{ at: NOW + 11 * HOUR, wait: 20 }] }],
        });
        expect(rideRows(snapshot, late)[0]?.next).toBe('1 am: 20 min');
    });
});
