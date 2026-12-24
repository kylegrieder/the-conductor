import { beforeEach, describe, expect, it, vi } from 'vitest';

import { encode, futurePoints, parseHistory, parseLive } from '../functions/src/feed/themeparks';
import { FeedError } from '../functions/src/feed/types';
import { CLOSED, DOWN, NOT_OBSERVED, OPEN_NO_WAIT } from '../shared/contract';
import { historyPayload, livePayload, liveRide } from './fixtures';

const TIME = '2026-12-23T16:00:00-08:00';
const EARLY = '2026-12-23T08:00:00Z';
const LATE = '2026-12-23T16:00:00Z';

beforeEach(() => {
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
});

const ride = (over: Readonly<Record<string, unknown>>) => ({
    id: 'a',
    name: 'Invented Ride',
    entityType: 'ATTRACTION',
    status: 'OPERATING',
    ...over,
});
const show = (over: Readonly<Record<string, unknown>>) => ({
    id: 's',
    name: 'Invented Parade',
    entityType: 'SHOW',
    status: 'OPERATING',
    ...over,
});

describe('encode', () => {
    it.each([
        ['OPERATING', 35, 35],
        ['OPERATING', 0, 0],
        ['OPERATING', null, OPEN_NO_WAIT],
        ['DOWN', 35, DOWN],
        ['CLOSED', null, CLOSED],
        ['REFURBISHMENT', null, CLOSED],
        ['SOMETHING_NEW', 10, NOT_OBSERVED],
        [undefined, 10, NOT_OBSERVED],
        ['OPERATING', -5, OPEN_NO_WAIT],
        ['OPERATING', Number.NaN, OPEN_NO_WAIT],
        ['OPERATING', Number.POSITIVE_INFINITY, OPEN_NO_WAIT],
        ['OPERATING', 12.6, 13],
    ])('encodes %s with wait %s as %s', (status, wait, code) =>
        expect(encode(status, wait)).toBe(code),
    );
});

describe('parseLive', () => {
    it('keeps good rides when one is malformed', () => {
        const result = parseLive(livePayload([liveRide({ id: 'a', wait: 20 }), { id: 42 }]), 1000);
        expect(result.readings).toEqual([{ rideId: 'a', at: 1000, value: 20 }]);
    });

    it('throws FeedError when the envelope is wrong', () => {
        expect(() => parseLive({ error: 'x' }, 1000)).toThrow(FeedError);
    });

    it('reads hourly forecasts', () => {
        const forecast = [{ time: TIME, waitTime: 30 }];
        const result = parseLive(livePayload([liveRide({ id: 'a', forecast })]), 1000);
        expect(result.forecast.get('a')).toEqual([{ at: Date.parse(TIME), wait: 30 }]);
    });

    it('takes showtimes from shows only', () => {
        const showtimes = [{ startTime: TIME }];
        const result = parseLive(livePayload([ride({ showtimes }), show({ showtimes })]), 1000);
        expect(result.showtimes).toEqual([{ name: 'Invented Parade', starts: [Date.parse(TIME)] }]);
        expect(result.readings.map((r) => r.rideId)).toEqual(['a']);
    });

    it.each([
        ['queue', {}],
        ['null queue', { queue: null }],
        ['STANDBY', { queue: {} }],
        ['null STANDBY', { queue: { STANDBY: null } }],
        ['forecast', { forecast: null }],
        ['showtimes', { showtimes: null }],
    ])('keeps a ride with a missing %s', (_label, over) => {
        const result = parseLive(livePayload([ride(over)]), 1000);
        expect(result.readings).toEqual([{ rideId: 'a', at: 1000, value: OPEN_NO_WAIT }]);
    });

    it.each([
        ['forecast list', { forecast: 'soon' }],
        ['forecast entry', { forecast: [null, { time: 'x', waitTime: 5 }, { time: TIME }] }],
        ['showtimes', { showtimes: [{ startTime: 'later' }, 7] }],
        ['negative forecast wait', { forecast: [{ time: TIME, waitTime: -1 }] }],
    ])('keeps the wait when the %s is malformed', (_label, over) => {
        const queue = { STANDBY: { waitTime: 25 } };
        const result = parseLive(livePayload([ride({ queue, ...over })]), 1000);
        expect(result.readings).toEqual([{ rideId: 'a', at: 1000, value: 25 }]);
        expect(result.forecast.size).toBe(0);
    });

    it('skips only the bad forecast entry', () => {
        const forecast = [
            { time: 'x', waitTime: 5 },
            { time: TIME, waitTime: 29.5 },
        ];
        const result = parseLive(livePayload([ride({ forecast })]), 1000);
        expect(result.forecast.get('a')).toEqual([{ at: Date.parse(TIME), wait: 30 }]);
    });

    it('never returns an unparseable showtime', () => {
        const showtimes = [{ startTime: 'later' }, { startTime: TIME }];
        const result = parseLive(livePayload([show({ showtimes })]), 1000);
        expect(result.showtimes[0]?.starts).toEqual([Date.parse(TIME)]);
    });
});

describe('parseHistory', () => {
    const row = (time: string, wait: number) => ({
        time,
        status: 'OPERATING',
        queue: { STANDBY: { waitTime: wait } },
    });

    it('reads the opening state and the rows in time order', () => {
        const entity = ride({
            opening: { time: EARLY, status: 'CLOSED' },
            history: [row(LATE, 15)],
        });
        expect(parseHistory(historyPayload([entity])).readings).toEqual([
            { rideId: 'a', at: Date.parse(EARLY), value: CLOSED },
            { rideId: 'a', at: Date.parse(LATE), value: 15 },
        ]);
    });

    it('sorts rows by time', () => {
        const entity = ride({ history: [row(LATE, 15), row(EARLY, 5)] });
        const { readings } = parseHistory(historyPayload([entity]));
        expect(readings.map((r) => r.value)).toEqual([5, 15]);
    });

    it('skips rows with an unparseable time', () => {
        const entity = ride({
            opening: { time: 'x', status: 'CLOSED' },
            history: [row('y', 5), null, row(LATE, 15)],
        });
        const { readings } = parseHistory(historyPayload([entity]));
        expect(readings.map((r) => r.value)).toEqual([15]);
    });

    it.each([
        ['missing', {}],
        ['null', { opening: null }],
    ])('accepts a %s opening', (_label, over) => {
        const entity = ride({ ...over, history: [row(LATE, 15)] });
        expect(parseHistory(historyPayload([entity])).readings).toHaveLength(1);
    });

    it('leaves out a show cancelled before it began, but not one that ended', () => {
        const [first, second] = ['2026-07-14T20:00:00Z', '2026-07-14T23:00:00Z'];
        const listing = (...starts: string[]) => starts.map((startTime) => ({ startTime }));
        const entity = show({
            opening: { time: '2026-07-14T15:00:00Z', showtimes: listing(first, second) },
            history: [
                { time: '2026-07-14T21:00:00Z', showtimes: listing(second) },
                { time: '2026-07-14T22:00:00Z', showtimes: [] },
            ],
        });
        expect(parseHistory(historyPayload([entity])).showtimes[0]?.starts).toEqual([
            Date.parse(first),
        ]);
    });

    it('leaves out a show called off just after it was due to begin', () => {
        const starts = ['2026-07-14T20:00:00Z', '2026-07-14T23:00:00Z'];
        const listing = (list: string[]) => list.map((startTime) => ({ startTime }));
        const entity = show({
            opening: { time: '2026-07-14T15:00:00Z', showtimes: listing(starts) },
            history: [{ time: '2026-07-14T23:07:00Z', showtimes: listing(starts.slice(0, 1)) }],
        });
        expect(parseHistory(historyPayload([entity])).showtimes[0]?.starts).toEqual([
            Date.parse('2026-07-14T20:00:00Z'),
        ]);
    });

    it('collects each showtime once', () => {
        const showtimes = [{ startTime: TIME }];
        const entity = show({
            opening: { time: EARLY, showtimes },
            history: [{ time: LATE, showtimes }],
        });
        expect(parseHistory(historyPayload([entity])).showtimes).toEqual([
            { name: 'Invented Parade', starts: [Date.parse(TIME)] },
        ]);
    });

    it('keeps good entities when one is malformed', () => {
        const entities = [{ id: 42 }, ride({ history: [row(LATE, 15)] })];
        expect(parseHistory(historyPayload(entities)).readings).toHaveLength(1);
    });

    it('throws FeedError when the envelope is wrong', () => {
        expect(() => parseHistory({ error: 'x' })).toThrow(FeedError);
    });
});

describe('futurePoints', () => {
    it('drops forecast hours that have passed', () => {
        const points = [
            { at: 10, wait: 5 },
            { at: 20, wait: 8 },
        ];
        expect(futurePoints(points, 10)).toEqual([{ at: 20, wait: 8 }]);
        expect(futurePoints([{ at: 10, wait: 5 }], 50)).toEqual([]);
    });
});
