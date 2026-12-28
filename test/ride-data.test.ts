import { describe, expect, it, vi } from 'vitest';

import { createFeedClient, type RideDataClient } from '../functions/src/feed/client';
import { oursFor } from '../functions/src/feed/parky-rides';
import {
    DAYS_KEPT,
    parseDown,
    parseHours,
    parseLanes,
    parseReliability,
    readRideData,
} from '../functions/src/feed/ride-data';
import { updateRideData } from '../functions/src/ride-data';
import { NO_RIDE_DATA, type RideData, type RideRecord } from '../shared/ride-data';

const NOW = Date.parse('2026-12-28T20:00:00Z');
const MINUTE = 60_000;
const SPACE = 'disneyland-park_space-mountain';
const OURS = oursFor(SPACE) ?? '';
const fail = async () => {
    throw new Error('offline');
};

const best = (extra: object = {}) => ({
    date: '2026-12-28',
    predicted_hours: [],
    typical_hours: [{ hour: 8, typical_wait_minutes: 25.4 }],
    disney_forecast: { hours: [] },
    ...extra,
});
const outages = (...spans: [string, string | null][]) => ({
    outages: spans.map(([started_at, ended_at]) => ({ started_at, ended_at })),
});
const lanes = (lane: object) => ({
    live_data_status: 'live',
    prices: [{ product: 'multi_pass', price: 41 }],
    rides: [{ ride_id: SPACE, lightning_lane: lane }],
});

function makeClient(changes: Partial<RideDataClient> = {}): RideDataClient {
    return {
        bestTimes: vi.fn(async () => best()),
        outages: vi.fn(async () => outages()),
        reliability: vi.fn(async () => ({ rides: [] })),
        lanes: vi.fn(async () => lanes({ type: 'multi_pass', state: 'FINISHED' })),
        ...changes,
    };
}

describe('the waits expected through a day', () => {
    it('come from Parky, then Disney, then what is usual', () => {
        const predicted_hours = [
            { hour: 9, predicted_wait_minutes: 30, park_closed: false },
            { hour: 23, predicted_wait_minutes: 5, park_closed: true },
        ];
        const disney_forecast = { hours: [{ hour: 10, wait_minutes: 40 }] };
        expect(parseHours(best({ predicted_hours, disney_forecast })).hours).toEqual([
            { hour: 9, wait: 30 },
        ]);
        expect(parseHours(best({ disney_forecast })).hours).toEqual([{ hour: 10, wait: 40 }]);
        expect(parseHours(best()).hours).toEqual([{ hour: 8, wait: 25 }]);
    });

    it('are none on a day that Parky says the park is shut', () => {
        const predicted_hours = [{ hour: 9, predicted_wait_minutes: 5, park_closed: true }];
        expect(parseHours(best({ predicted_hours })).hours).toEqual([]);
    });
});

describe('the minutes a ride was down', () => {
    it('are counted on the day they fell, and only while the park could be open', () => {
        const payload = outages(
            ['2026-12-27T18:00:00.000Z', '2026-12-27T18:30:00.000Z'],
            // From 11 pm until 9 the next morning.
            ['2026-12-27T07:00:00.000Z', '2026-12-27T17:00:00.000Z'],
        );
        const { down, downTo } = parseDown(payload, NOW);
        expect(downTo).toBe('2026-12-28');
        expect(down).toHaveLength(DAYS_KEPT);
        expect(down.slice(-3)).toEqual([60, 90, 0]);
    });

    it('run up to now for a ride that is still down', () => {
        const payload = outages(['2026-12-28T19:45:00.000Z', null]);
        expect(parseDown(payload, NOW).down.at(-1)).toBe(15);
    });

    it('start at 8 am in summer too', () => {
        const july = Date.parse('2026-07-10T20:00:00Z');
        const payload = outages(['2026-07-10T14:00:00.000Z', '2026-07-10T15:10:00.000Z']);
        expect(parseDown(payload, july).down.at(-1)).toBe(10);
    });
});

describe('Lightning Lanes', () => {
    it('give the next time to return, and the price of one sold alone', () => {
        const single = lanes({
            type: 'single_pass',
            state: 'AVAILABLE',
            return_start: '2026-12-29T02:25:00.000Z',
            price: { amount: 36 },
        });
        expect(parseLanes(single, NOW)).toEqual({
            at: NOW,
            multiPassPrice: 41,
            rides: {
                [OURS]: { kind: 'single', returnAt: Date.parse('2026-12-29T02:25:00Z'), price: 36 },
            },
        });
    });

    it('have no time to return once they are gone', () => {
        const gone = lanes({ type: 'multi_pass', state: 'FINISHED', return_start: null });
        expect(parseLanes(gone, NOW).rides[OURS]).toEqual({ kind: 'multi' });
    });

    it('are left out in a state that says neither', () => {
        const paused = lanes({ type: 'multi_pass', state: 'TEMP_FULL', return_start: null });
        expect(parseLanes(paused, NOW).rides).toEqual({});
    });

    it('are not taken from an answer that is not live', () => {
        const old = {
            ...lanes({ type: 'multi_pass', state: 'FINISHED' }),
            live_data_status: 'stale',
        };
        expect(() => parseLanes(old, NOW)).toThrow('Unexpected');
    });
});

describe('reliability', () => {
    it('is kept for the rides on the map', () => {
        const ride = { uptime_pct: 92.5, outages_per_day: 1.5, average_outage_minutes: 50 };
        const rides = [
            { ride_id: SPACE, ...ride },
            { ride_id: 'elsewhere', ...ride },
        ];
        expect(parseReliability({ rides }, NOW).rides).toEqual({
            [OURS]: { upPercent: 92.5, perDay: 1.5, minutesEach: 50 },
        });
    });
});

describe('a ride that never stopped', () => {
    it('keeps its record, though Parky has no average for it', () => {
        const ride = { uptime_pct: 100, outages_per_day: 0, average_outage_minutes: null };
        const { rides } = parseReliability({ rides: [{ ride_id: SPACE, ...ride }] }, NOW);
        expect(rides[OURS]).toEqual({ upPercent: 100, perDay: 0, minutesEach: 0 });
    });
});

describe('reading it all', () => {
    it('keeps the day it had when only the other one arrives', async () => {
        const dated = (date: string) => ({ ...best(), date });
        const both = async (_: string, day: string) =>
            dated(day === 'today' ? '2026-12-28' : '2026-12-29');
        const first = await readRideData(makeClient({ bestTimes: both }), NO_RIDE_DATA, NOW);
        const [id = ''] = Object.keys(first.records);
        const half = async (_: string, day: string) => (day === 'today' ? fail() : both(_, day));
        const only: RideData = {
            ...first,
            records: { [id]: { ...first.records[id], at: 0 } as RideRecord },
        };
        const next = await readRideData(makeClient({ bestTimes: half }), only, NOW + MINUTE);
        expect(next.records[id]?.days.map(({ date }) => date)).toEqual([
            '2026-12-28',
            '2026-12-29',
        ]);
        const tomorrow = await readRideData(
            makeClient({ bestTimes: fail }),
            only,
            NOW + 1440 * MINUTE,
        );
        expect(tomorrow.records[id]?.days.map(({ date }) => date)).toEqual(['2026-12-29']);
    });

    it('takes a few rides at a time, each in its turn', async () => {
        const client = makeClient();
        const first = await readRideData(client, NO_RIDE_DATA, NOW);
        const second = await readRideData(client, first, NOW + 5 * MINUTE);
        expect(Object.keys(first.records)).toHaveLength(4);
        expect(Object.keys(second.records)).toHaveLength(8);
        expect(client.reliability).toHaveBeenCalledTimes(2);
        expect(client.lanes).toHaveBeenCalledTimes(4);
    });

    it('stays far below the 20,000 requests a day that a key allows', async () => {
        let asked = 0;
        const count = (answer: unknown) => async () => {
            asked++;
            return answer;
        };
        const client = makeClient({
            bestTimes: count(best()),
            outages: count(outages()),
            reliability: count({ rides: [] }),
            lanes: count(lanes({ type: 'multi_pass', state: 'FINISHED' })),
        });
        let data = NO_RIDE_DATA;
        for (let i = 0; i < 288; i++) data = await readRideData(client, data, NOW + i * 5 * MINUTE);
        expect(Object.keys(data.records).length).toBeGreaterThan(50);
        expect(asked).toBeLessThan(2500);
    });

    it('keeps what it knew when a read fails, and still moves on to the next ride', async () => {
        const known = await readRideData(makeClient(), NO_RIDE_DATA, NOW);
        const [id = ''] = Object.keys(known.records);
        const later = NOW + 300 * MINUTE;
        const broken = makeClient({
            bestTimes: fail,
            outages: fail,
            lanes: fail,
            reliability: fail,
        });
        let data = known;
        for (let i = 0; i < 20; i++)
            data = await readRideData(broken, data, later + i * 5 * MINUTE);
        expect(data.records[id]?.days).toEqual(known.records[id]?.days);
        expect(data.records[id]?.at).toBeGreaterThan(NOW);
        expect(data.lanes).toEqual(known.lanes);
    });

    it('is left alone without a key, and never fails the run', async () => {
        const store = { load: vi.fn(fail), save: vi.fn(), snapshot: async () => null };
        await updateRideData(null, store, NOW);
        expect(store.load).not.toHaveBeenCalled();
        await expect(updateRideData(makeClient(), store, NOW)).resolves.toBeUndefined();
        expect(createFeedClient(fetch, null).rideData).toBeNull();
    });

    it('never asks again without a key that was refused', async () => {
        const fetcher = vi.fn(async () => new Response('', { status: 401 }));
        const { rideData } = createFeedClient(fetcher, 'pk_test');
        await expect(rideData?.lanes('dl')).rejects.toThrow('401');
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
});
