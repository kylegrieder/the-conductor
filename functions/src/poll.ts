import type { Park, ParkSnapshot } from '../../shared/contract';
import { RIDES } from '../../shared/rides';

import type { FeedClient } from './feed/client';
import { toShows } from './feed/shows';
import { parseHistory, parseLive } from './feed/themeparks';
import { FeedError, type LiveResult } from './feed/types';
import { parseTraffic } from './feed/traffic';
import { parseWeather } from './feed/weather';
import { log } from './log';
import {
    applyHistory,
    applyLive,
    applyTraffic,
    EMPTY_STATE,
    needsBackfill,
    toSnapshot,
    type HistoryInput,
    type ParkState,
} from './park-state';

const WEATHER_EVERY_MS = 900_000;
const DAY_MS = 86_400_000;
const PARKS: readonly Park[] = ['dl', 'dca'];
const losAngelesDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    dateStyle: 'short',
});

export interface Store {
    load(): Promise<ParkState | null>;
    save(state: ParkState, snapshot: ParkSnapshot): Promise<void>;
    snapshot(): Promise<string | null>;
}

export async function poll(client: FeedClient, store: Store, now: number): Promise<void> {
    const [previous, dl, dca] = await Promise.all([
        store.load(),
        client.live('dl'),
        client.live('dca'),
    ]);
    const live = { dl: readPark('dl', dl, now), dca: readPark('dca', dca, now) };
    let state = applyLive(previous ?? EMPTY_STATE, live, now);
    const [weather, history, mph] = await Promise.all([
        now - state.weatherAt >= WEATHER_EVERY_MS
            ? attempt('weather', async () => parseWeather(await client.weather()))
            : null,
        needsBackfill(state, now) ? attempt('history', () => readHistory(client, now)) : null,
        attempt('traffic', async () => parseTraffic(await client.traffic(), now)),
    ]);
    state = applyTraffic(state, mph, now);
    if (weather) state = { ...state, weather, weatherAt: now };
    if (needsBackfill(state, now)) state = { ...state, backfilledAt: now };
    if (history) state = applyHistory(state, history, now);
    await store.save(state, toSnapshot(state));
    log('info', 'poll.saved', {
        readings: live.dl.readings.length + live.dca.readings.length,
        backfilled: history !== null,
    });
}

// Saving an empty answer would blank a whole park and call it up to date.
function readPark(park: Park, payload: unknown, now: number): LiveResult {
    const result = parseLive(payload, now);
    const reported = new Set(result.readings.map((reading) => reading.rideId));
    if (!RIDES.some((ride) => ride.park === park && reported.has(ride.id))) {
        throw new FeedError(`No known rides in the live data for ${park}`);
    }
    return result;
}

async function readHistory(client: FeedClient, now: number): Promise<HistoryInput> {
    const days = [...new Set([now - DAY_MS, now].map((at) => losAngelesDay.format(at)))];
    const parks = await Promise.all(
        PARKS.map(async (park) => {
            const [gaps, ...payloads] = await Promise.all([
                client.knownGaps(park),
                ...days.map((day) => client.history(park, day)),
            ]);
            return { park, gaps, parsed: payloads.map(parseHistory) };
        }),
    );
    return {
        gaps: parks.flatMap(({ gaps }) => gaps),
        readings: parks
            .flatMap(({ parsed }) => parsed.flatMap(({ readings }) => readings))
            .sort((a, b) => a.at - b.at),
        shows: parks.flatMap(({ park, parsed }) =>
            parsed.flatMap(({ showtimes }) => toShows(showtimes, park)),
        ),
    };
}

// Live waits are worth saving even when an optional feed is down.
async function attempt<T>(feed: string, read: () => Promise<T>): Promise<T | null> {
    try {
        return await read();
    } catch (err) {
        log('warn', 'poll.feed_failed', { feed, error: String(err) });
        return null;
    }
}
