import { describe, expect, it, vi } from 'vitest';

import { createFeedClient, type FeedClient } from '../functions/src/feed/client';
import { PARKY_RIDES } from '../functions/src/feed/parky-rides';
import { FeedError } from '../functions/src/feed/types';
import { EMPTY_STATE, type ParkState } from '../functions/src/park-state';
import { poll, type Store } from '../functions/src/poll';
import { NOT_OBSERVED, type Park, type ParkSnapshot } from '../shared/contract';
import { RIDES } from '../shared/rides';

import {
    historyPayload,
    livePayload,
    liveRide,
    parkyCrowds,
    parkyShows,
    parkyWaits,
    trafficPayload,
} from './fixtures';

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

const fail = async () => {
    throw new FeedError('down');
};

// Parky is down unless a test says otherwise.
function makeClient(over: Partial<FeedClient> = {}): FeedClient {
    return {
        parkyWaits: vi.fn(fail),
        parkyShows: vi.fn(fail),
        parkyCrowds: vi.fn(fail),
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

describe('the two sources of waits', () => {
    const slug = (park: Park) => PARKY_RIDES[rideIn(park)] ?? '';
    const START = '2026-07-16T04:00:00.000Z';
    const DAYS = [
        ['2026-07-15', 7],
        ['2026-07-16', 4],
    ] as const;
    const withParky = (over: Partial<FeedClient> = {}) =>
        makeClient({
            parkyWaits: vi.fn(async (park) =>
                parkyWaits([{ ride_id: slug(park), wait_minutes: 40 }]),
            ),
            parkyShows: vi.fn(async (park) =>
                parkyShows(park === 'dl' ? [{ name: 'Fantasmic!', starts: [START] }] : []),
            ),
            parkyCrowds: vi.fn(async () => parkyCrowds(DAYS)),
            ...over,
        });
    const waitNow = (snapshot: ParkSnapshot | null, id: string) =>
        snapshot?.rides.find((ride) => ride.id === id)?.series.at(-1);

    it('put Parky first', async () => {
        const { saved, store } = makeStore();
        await poll(withParky(), store, NOW);
        expect(waitNow(saved.snapshot, rideIn('dl'))).toBe(40);
        expect(saved.snapshot?.sources).toEqual({ dl: 'parky', dca: 'parky' });
        expect(saved.snapshot?.shows.map(({ name }) => name)).toEqual(['Fantasmic!']);
    });

    it('fall back to ThemeParks.wiki for just the park that Parky cannot answer for', async () => {
        const { saved, store } = makeStore();
        const waits = async (park: Park) =>
            park === 'dl' ? fail() : parkyWaits([{ ride_id: slug(park), wait_minutes: 40 }]);
        await poll(withParky({ parkyWaits: waits }), store, NOW);
        expect(waitNow(saved.snapshot, rideIn('dl'))).toBe(25);
        expect(waitNow(saved.snapshot, rideIn('dca'))).toBe(40);
        expect(saved.snapshot?.sources).toEqual({ dl: 'themeparks', dca: 'parky' });
    });

    it('fall back when Parky answers with none of the rides', async () => {
        const { saved, store } = makeStore();
        await poll(withParky({ parkyWaits: async () => parkyWaits([]) }), store, NOW);
        expect(waitNow(saved.snapshot, rideIn('dl'))).toBe(25);
    });

    it('ask ThemeParks.wiki about a ride that Parky knows nothing of', async () => {
        const { saved, store } = makeStore();
        const [first = '', second = ''] = RIDES.filter(({ park }) => park === 'dl').map(
            ({ id }) => id,
        );
        const live = async () =>
            livePayload([first, second].map((id) => liveRide({ id, wait: 25 })));
        const waits = async () =>
            parkyWaits([
                { ride_id: PARKY_RIDES[first] ?? '', wait_minutes: 40 },
                { ride_id: PARKY_RIDES[second] ?? '', status: 'UNKNOWN', wait_minutes: null },
            ]);
        const client = withParky({
            live: async (park) =>
                park === 'dl' ? live() : livePayload([liveRide({ id: rideIn(park) })]),
            parkyWaits: async (park) => (park === 'dl' ? waits() : fail()),
        });
        await poll(client, store, NOW);
        expect(waitNow(saved.snapshot, first)).toBe(40);
        expect(waitNow(saved.snapshot, second)).toBe(25);
    });

    it('keep going, forecasts and all, when ThemeParks.wiki is the one that fails', async () => {
        const { saved, store } = makeStore();
        const time = new Date(NOW + 120 * MINUTE).toISOString();
        const live = async (park: Park) =>
            livePayload([liveRide({ id: rideIn(park), forecast: [{ time, waitTime: 50 }] })]);
        await poll(withParky({ live }), store, NOW);
        await poll(withParky({ live: fail }), store, NOW + 5 * MINUTE);
        expect(saved.snapshot?.updatedAt).toBe(NOW + 5 * MINUTE);
        expect(saved.snapshot?.forecast).toHaveLength(2);
    });

    it('fail and save nothing new only when both are down', async () => {
        const { saved, store } = makeStore();
        await poll(withParky(), store, NOW);
        const down = withParky({ parkyWaits: fail, live: fail });
        await expect(poll(down, store, NOW + 5 * MINUTE)).rejects.toThrow(FeedError);
        expect(saved.snapshot?.updatedAt).toBe(NOW);
    });

    it('stay inside the requests that Parky allows in a day without a key', async () => {
        const { store } = makeStore();
        const client = withParky();
        for (let i = 0; i < 288; i++) await poll(client, store, NOW + i * 5 * MINUTE);
        const asked = [client.parkyWaits, client.parkyShows, client.parkyCrowds].reduce(
            (sum, call) => sum + vi.mocked(call).mock.calls.length,
            0,
        );
        expect(asked).toBeLessThan(850);
    });

    it('stay inside that limit when every request to Parky fails', async () => {
        const { store } = makeStore();
        const client = makeClient();
        for (let i = 0; i < 288; i++) await poll(client, store, NOW + i * 5 * MINUTE);
        const asked = [client.parkyWaits, client.parkyShows, client.parkyCrowds].reduce(
            (sum, call) => sum + vi.mocked(call).mock.calls.length,
            0,
        );
        expect(asked).toBeLessThan(900);
    });

    it("keep tonight's shows when neither source can list them", async () => {
        const { saved, store } = makeStore();
        await poll(withParky(), store, NOW);
        const empty = withParky({ live: fail, parkyShows: async () => parkyShows([]) });
        await poll(empty, store, NOW + 20 * MINUTE);
        expect(saved.snapshot?.shows).toHaveLength(1);
        const down = withParky({ live: fail, parkyShows: fail });
        await poll(down, store, NOW + 180 * MINUTE);
        expect(saved.snapshot?.shows).toHaveLength(1);
    });

    it('drop a show that is called off just after it should have started', async () => {
        const { saved, store } = makeStore();
        const start = Date.parse(START);
        await poll(withParky(), store, start + 2 * MINUTE);
        const off = withParky({
            live: fail,
            parkyShows: async () =>
                parkyShows([
                    {
                        name: 'Magic Happens Parade',
                        starts: [new Date(start + 60 * MINUTE).toISOString()],
                    },
                ]),
        });
        for (const after of [7, 12, 17, 22]) await poll(off, store, start + after * MINUTE);
        expect(saved.snapshot?.shows.map(({ name }) => name)).not.toContain('Fantasmic!');
    });

    it('do not count a park where Parky knows nothing as an answer', async () => {
        const { saved, store } = makeStore();
        const parkyBlank = async (park: Park) =>
            parkyWaits([{ ride_id: slug(park), status: 'unavailable', wait_minutes: null }]);
        await poll(withParky({ parkyWaits: parkyBlank }), store, NOW);
        expect(saved.snapshot?.sources).toEqual({ dl: 'themeparks', dca: 'themeparks' });
        const neither = withParky({ parkyWaits: parkyBlank, live: fail });
        await expect(poll(neither, store, NOW + 5 * MINUTE)).rejects.toThrow(FeedError);
    });

    it("keep one park's crowd levels when only the other's fail", async () => {
        const { saved, store } = makeStore();
        const parkyCrowdsOf = async (park: Park) => (park === 'dl' ? parkyCrowds(DAYS) : fail());
        await poll(withParky({ parkyCrowds: parkyCrowdsOf }), store, NOW);
        expect(saved.snapshot?.crowds?.dl).toHaveLength(2);
        expect(saved.snapshot?.crowds?.dca).toEqual([]);
    });

    it('keep the crowd level for the start of the timeline after midnight', async () => {
        const { saved, store } = makeStore();
        await poll(withParky(), store, NOW);
        // Half past midnight on the 17th, when the timeline still begins on the park day of the 15th.
        await poll(withParky({ parkyCrowds: fail }), store, Date.parse('2026-07-17T07:30:00Z'));
        expect(saved.snapshot?.crowds?.dl.map(({ date }) => date)).toContain('2026-07-15');
    });

    it('keep the shows between looks, and use the other list once they are old', async () => {
        const { saved, store } = makeStore();
        await poll(withParky(), store, NOW);
        const later = withParky({ parkyShows: vi.fn(fail) });
        await poll(later, store, NOW + 5 * MINUTE);
        expect(later.parkyShows).not.toHaveBeenCalled();
        await poll(later, store, NOW + 20 * MINUTE);
        expect(saved.snapshot?.shows).toHaveLength(1);
        await poll(later, store, NOW + 90 * MINUTE);
        expect(saved.snapshot?.shows).toHaveLength(0);
    });

    it('keep yesterday and the days ahead in the crowd levels', async () => {
        const { saved, store } = makeStore();
        await poll(withParky(), store, NOW);
        const next = [['2026-07-16', 5]] as const;
        const tomorrow = withParky({ parkyCrowds: async () => parkyCrowds(next) });
        await poll(tomorrow, store, NOW + 24 * 60 * MINUTE);
        expect(saved.snapshot?.crowds?.dl.map(({ date, level }) => [date, level])).toEqual([
            ['2026-07-15', 7],
            ['2026-07-16', 5],
        ]);
        const down = withParky({ parkyCrowds: fail });
        await poll(down, store, NOW + 48 * 60 * MINUTE);
        expect(saved.snapshot?.crowds?.dl.map(({ date }) => date)).toEqual(['2026-07-16']);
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
