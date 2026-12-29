import { describe, expect, it } from 'vitest';

import { downtownCrowd, lookLabel, parkNow } from '../shared/park-now';
import { CLOSED, DOWN, NOT_OBSERVED, OPEN_NO_WAIT, type WeatherHour } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { trafficAt } from '../shared/traffic';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;

function withSamples(...samples: number[]) {
    const rides = samples.map((sample, i) => ({
        id: RIDES[i]?.id ?? '',
        series: flatSeries(sample),
    }));
    return makeSnapshot({ rides });
}

const hour = (at: number, cloud: number): WeatherHour => ({ at, cloud, tempF: 70, rainMm: 0 });

describe('parkNow', () => {
    it('reads each sample code as its own look', () => {
        const snapshot = withSamples(45, 0, DOWN, CLOSED, OPEN_NO_WAIT, NOT_OBSERVED);
        expect(parkNow(snapshot, NOW).rides).toEqual([
            { id: RIDES[0]?.id, kind: 'wait', minutes: 45 },
            { id: RIDES[1]?.id, kind: 'wait', minutes: 0 },
            { id: RIDES[2]?.id, kind: 'down' },
            { id: RIDES[3]?.id, kind: 'closed' },
            { id: RIDES[4]?.id, kind: 'open' },
            { id: RIDES[5]?.id, kind: 'unknown' },
        ]);
    });

    it('leaves out a ride it does not know', () => {
        const snapshot = makeSnapshot({ rides: [{ id: 'unknown', series: flatSeries(5) }] });
        expect(parkNow(snapshot, NOW).rides).toEqual([]);
    });

    it('averages posted waits only', () => {
        const snapshot = withSamples(30, 60, DOWN, OPEN_NO_WAIT, NOT_OBSERVED);
        expect(parkNow(snapshot, NOW).average).toBe(45);
    });

    it('works out how much of the park is open and how busy it is', () => {
        const park = parkNow(withSamples(9, CLOSED, CLOSED, CLOSED, NOT_OBSERVED), NOW);
        expect(park.openShare).toBe(0.25);
        expect(park.lamps).toBeCloseTo(0.375);
        expect(park.crowd).toBeCloseTo(0.375 * (0.35 + 9 / 45));
    });

    it('empties a closed park while the other stays busy', () => {
        const rides = RIDES.map(({ id, park }) => ({
            id,
            series: flatSeries(park === 'dl' ? 45 : CLOSED),
        }));
        const { crowds } = parkNow(makeSnapshot({ rides }), NOW);
        expect(crowds).toEqual({ dl: 1, dca: 0 });
    });

    it('treats data over two hours old as unknown', () => {
        const snapshot = withSamples(45, CLOSED);
        expect(parkNow(snapshot, NOW + 2 * HOUR).rides[0]?.kind).toBe('wait');
        const stale = parkNow(snapshot, NOW + 2 * HOUR + 1);
        expect(stale.rides.map((ride) => ride.kind)).toEqual(['unknown', 'unknown']);
        expect(stale.crowd).toBe(0);
    });

    it('keeps the lamps on when nothing is known', () => {
        expect(parkNow(undefined, NOW)).toEqual({
            traffic: trafficAt(NOW),
            rides: [],
            average: 0,
            openShare: 1,
            crowd: 0,
            crowds: { dl: 0, dca: 0 },
            downtown: 0,
            parked: 0,
            lamps: 1,
            cloud: 0,
            rain: 0,
            wet: 0,
        });
    });

    it('dims the lamps and empties the paths when every ride is closed', () => {
        const park = parkNow(withSamples(CLOSED, CLOSED), NOW);
        expect(park).toMatchObject({ lamps: 0, crowd: 0, openShare: 0 });
    });

    it('lets the clouds change between one hour and the next', () => {
        const snapshot = makeSnapshot({
            weather: [hour(NOW - HOUR, 10), hour(NOW, 75), hour(NOW + HOUR, 100)],
        });
        expect(parkNow(snapshot, NOW + HOUR / 4).cloud).toBeCloseTo(0.8125);
        expect(parkNow(snapshot, NOW + (3 * HOUR) / 4).cloud).toBeCloseTo(0.9375);
    });
});

describe('lookLabel', () => {
    it.each([
        [{ id: 'a', kind: 'wait', minutes: 45 }, '45 min'],
        [{ id: 'a', kind: 'wait', minutes: 0 }, 'walk on'],
        [{ id: 'a', kind: 'open' }, 'open'],
        [{ id: 'a', kind: 'down' }, 'down'],
        [{ id: 'a', kind: 'closed' }, 'closed'],
        [{ id: 'a', kind: 'unknown' }, ''],
    ] as const)('words %o as "%s"', (look, label) => {
        expect(lookLabel(look)).toBe(label);
    });
});

describe('downtownCrowd', () => {
    const at = (time: string) => Date.parse(`2026-12-23T${time}:00-08:00`);

    it('follows the time of day in Anaheim', () => {
        expect(downtownCrowd(at('04:00'), 1)).toBe(0);
        expect(downtownCrowd(at('19:00'), 1)).toBe(1);
        expect(downtownCrowd(at('10:00'), 1)).toBeLessThan(downtownCrowd(at('13:00'), 1));
    });

    it('grows with the crowd in the parks but does not need one', () => {
        expect(downtownCrowd(at('19:00'), 0)).toBe(0.5);
    });

    it('stays empty when nothing is known about the parks', () => {
        expect(parkNow(undefined, at('19:00')).downtown).toBe(0);
        expect(parkNow(withSamples(CLOSED), NOW).crowd).toBe(0);
    });

    it('carries on after the parks close', () => {
        const closed = parkNow(withSamples(CLOSED), NOW);
        expect(closed.crowd).toBe(0);
        expect(closed.downtown).toBeGreaterThan(0);
    });
});

describe('looking back and ahead', () => {
    const [first, second] = RIDES.map(({ id }) => id);
    const snapshot = makeSnapshot({
        rides: [
            { id: first ?? '', series: flatSeries(45, 10) },
            { id: second ?? '', series: flatSeries(20) },
        ],
        forecast: [
            {
                id: first ?? '',
                points: [
                    { at: NOW + HOUR, wait: 30 },
                    { at: NOW + 2 * HOUR, wait: 60 },
                ],
            },
        ],
    });

    it('shows what was measured at a past time, however old the data is', () => {
        expect(parkNow(snapshot, NOW, NOW - HOUR).rides[0]).toMatchObject({ minutes: 10 });
        expect(parkNow(snapshot, NOW + 9 * HOUR, NOW - HOUR).rides[0]).toMatchObject({
            kind: 'wait',
            minutes: 10,
        });
        expect(parkNow(snapshot, NOW, NOW - 30 * HOUR).rides[0]).toMatchObject({ kind: 'unknown' });
    });

    it('joins hourly forecasts, and never guesses one', () => {
        const { rides, average } = parkNow(snapshot, NOW, NOW + 1.5 * HOUR);
        expect(rides).toEqual([
            { id: first, kind: 'forecast', minutes: 45 },
            { id: second, kind: 'no-forecast' },
        ]);
        expect(average).toBe(45);
        expect(parkNow(snapshot, NOW, NOW + 3 * HOUR).rides[0]?.kind).toBe('no-forecast');
    });

    it('never words a forecast like a measurement', () => {
        expect(lookLabel({ id: 'a', kind: 'forecast', minutes: 43 })).toBe('about 45 min');
        expect(lookLabel({ id: 'a', kind: 'no-forecast' })).toBe('no forecast');
    });

    it('uses the clouds of the time shown', () => {
        const cloudy = { ...snapshot, weather: [hour(NOW - 5 * HOUR, 80), hour(NOW, 10)] };
        expect(parkNow(cloudy, NOW, NOW - 5 * HOUR).cloud).toBe(0.8);
    });
});

describe('what is not known', () => {
    const id = RIDES[0]?.id ?? '';
    const MINUTE = 60_000;

    it('claims no forecast for the hours before the first one', () => {
        const points = [{ at: NOW + 3 * HOUR, wait: 20 }];
        const snapshot = makeSnapshot({
            rides: [{ id, series: flatSeries(CLOSED) }],
            forecast: [{ id, points }],
        });
        const { rides, crowd } = parkNow(snapshot, NOW, NOW + HOUR);
        expect(rides[0]?.kind).toBe('no-forecast');
        expect(crowd).toBe(0);
        expect(parkNow(snapshot, NOW, NOW + 2.5 * HOUR).rides[0]?.kind).toBe('forecast');
    });

    it('does not stretch the last reading over an outage', () => {
        const snapshot = makeSnapshot({ rides: [{ id, series: flatSeries(30) }] });
        const later = NOW + 5 * HOUR;
        expect(parkNow(snapshot, later, NOW + HOUR).rides[0]?.kind).toBe('unknown');
        expect(parkNow(snapshot, NOW + 6 * MINUTE).rides[0]?.kind).toBe('wait');
    });
});
