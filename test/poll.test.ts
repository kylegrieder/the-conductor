import { describe, expect, it, vi } from 'vitest';

import { createFeedClient, type FeedClient } from '../functions/src/feed/client';
import { FeedError } from '../functions/src/feed/types';
import { EMPTY_STATE, type ParkState } from '../functions/src/park-state';
import { poll, type Store } from '../functions/src/poll';
import { NOT_OBSERVED, type Park, type ParkSnapshot } from '../shared/contract';
import { RIDES } from '../shared/rides';

import { historyPayload, livePayload, liveRide, trafficPayload } from './fixtures';

const NOW = Date.parse('2026-07-15T21:00:00Z');
const MINUTE = 60_000;
const rideIn = (park: Park) => RIDES.find((ride) => ride.park === park)?.id ?? '';
const WEATHER = {
    hourly: {
        time: [NOW / 1000],
        temperature_2m: [75],
        cloud_cover: [10],
        precipitation: [0],
    },
};

function makeClient(over: Partial<FeedClient> = {}): FeedClient {
    return {
        live: vi.fn(async (park) => livePayload([liveRide({ id: rideIn(park), wait: 25 })])),
        history: vi.fn(async () => historyPayload([])),
        knownGaps: vi.fn(async () => []),
        weather: vi.fn(async () => WEATHER),
        traffic: vi.fn(async () => trafficPayload(NOW)),
        ...over,
    };
}

function makeStore() {
    const saved: { state: ParkState | null; snapshot: ParkSnapshot | null } = {
        state: null,
        snapshot: null,
    };
    const store: Store = {
        load: async () => saved.state,
        save: async (state, snapshot) => {
            Object.assign(saved, { state, snapshot });
        },
        snapshot: async () => saved.snapshot && JSON.stringify(saved.snapshot),
    };
    return { saved, store };
}

const fail = async () => {
    throw new FeedError('down');
};

describe('poll', () => {
    it('saves a snapshot on the first run', async () => {
        const { saved, store } = makeStore();
        await poll(makeClient(), store, NOW);
        expect(saved.snapshot?.updatedAt).toBe(NOW);
        expect(saved.snapshot?.weather).toHaveLength(1);
    });

    it('fails and saves nothing when a park cannot be read', async () => {
        const { saved, store } = makeStore();
        await expect(poll(makeClient({ live: fail }), store, NOW)).rejects.toThrow(FeedError);
        expect(saved.state).toBeNull();
    });

    it('keeps the last good data when a park comes back empty', async () => {
        const { saved, store } = makeStore();
        await poll(makeClient(), store, NOW);
        const unknown = livePayload([liveRide({ id: 'renamed' })]);
        for (const payload of [livePayload([]), unknown]) {
            const client = makeClient({ live: async () => payload });
            await expect(poll(client, store, NOW + 5 * MINUTE)).rejects.toThrow(FeedError);
        }
        expect(saved.snapshot?.updatedAt).toBe(NOW);
    });

    it('saves live waits when history fails, and waits before trying again', async () => {
        const { saved, store } = makeStore();
        const client = makeClient({ history: vi.fn(fail) });
        await poll(client, store, NOW);
        expect(saved.snapshot?.rides[0]?.series.at(-1)).toBe(25);
        const calls = vi.mocked(client.history).mock.calls.length;
        await poll(client, store, NOW + 5 * MINUTE);
        expect(client.history).toHaveBeenCalledTimes(calls);
        await poll(client, store, NOW + 30 * MINUTE);
        expect(client.history).toHaveBeenCalledTimes(calls * 2);
    });

    it('keeps earlier weather when weather fails', async () => {
        const { saved, store } = makeStore();
        await poll(makeClient(), store, NOW);
        await poll(makeClient({ weather: fail }), store, NOW + 20 * MINUTE);
        expect(saved.snapshot?.weather).toHaveLength(1);
        expect(saved.snapshot?.updatedAt).toBe(NOW + 20 * MINUTE);
    });

    it('records the traffic, and a gap when it cannot be read', async () => {
        const { saved, store } = makeStore();
        await poll(makeClient(), store, NOW);
        expect(saved.snapshot?.traffic?.at(-1)).toBe(60);
        await poll(makeClient({ traffic: fail }), store, NOW + 5 * MINUTE);
        expect(saved.snapshot?.traffic?.slice(-2)).toEqual([60, NOT_OBSERVED]);
    });

    it('never fills an outage with a speed nobody measured', async () => {
        const { saved, store } = makeStore();
        const traffic = (at: number) => ({ traffic: async () => trafficPayload(at) });
        const back = NOW + 285 * MINUTE;
        await poll(makeClient(), store, NOW);
        await poll(makeClient(traffic(back)), store, back);
        expect(saved.snapshot?.traffic?.at(-1)).toBe(60);
        expect(saved.snapshot?.traffic?.slice(-56, -1)).toEqual(Array(55).fill(NOT_OBSERVED));
    });

    it('carries on from a state saved before traffic was recorded', async () => {
        const { saved, store } = makeStore();
        await poll(makeClient(), store, NOW);
        const { traffic: _, ...old } = saved.state ?? EMPTY_STATE;
        saved.state = old;
        await poll(makeClient(), store, NOW + 5 * MINUTE);
        expect(saved.snapshot?.traffic?.at(-1)).toBe(60);
    });

    it('reads weather every 15 minutes', async () => {
        const { store } = makeStore();
        const client = makeClient();
        for (const minutes of [0, 5, 10, 15]) await poll(client, store, NOW + minutes * MINUTE);
        expect(client.weather).toHaveBeenCalledTimes(2);
    });

    it('asks for both Los Angeles days the last 24 hours touch', async () => {
        const client = makeClient();
        await poll(client, makeStore().store, Date.parse('2026-07-16T02:00:00Z'));
        const days = vi.mocked(client.history).mock.calls.map(([, day]) => day);
        expect(new Set(days)).toEqual(new Set(['2026-07-14', '2026-07-15']));
    });
});

describe('createFeedClient', () => {
    it('throws FeedError with the status and path', async () => {
        const fetcher = vi.fn(async () => new Response('no', { status: 429 }));
        await expect(createFeedClient(fetcher).live('dl')).rejects.toThrow(/429.*\/live/);
    });

    it('wraps a network failure in FeedError', async () => {
        const fetcher = vi.fn(async () => {
            throw new TypeError('offline');
        });
        await expect(createFeedClient(fetcher).weather()).rejects.toThrow(FeedError);
    });

    it('reads known gaps and skips malformed ones', async () => {
        const knownGaps = [
            { from: '2026-07-01T00:00:00Z', to: '2026-07-01T02:00:00Z' },
            { from: 'soon', to: '2026-07-01T02:00:00Z' },
        ];
        const fetcher = vi.fn(async () => Response.json({ knownGaps }));
        expect(await createFeedClient(fetcher).knownGaps('dl')).toEqual([
            {
                from: Date.parse('2026-07-01T00:00:00Z'),
                to: Date.parse('2026-07-01T02:00:00Z'),
            },
        ]);
    });
});
