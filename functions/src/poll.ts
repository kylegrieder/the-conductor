import type { Park, ParkSnapshot } from '../../shared/contract';

import type { FeedClient } from './feed/client';
import { toShows } from './feed/shows';
import { parseHistory, parseLive } from './feed/themeparks';
import { parseWeather } from './feed/weather';
import { log } from './log';
import {
    applyHistory,
    applyLive,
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
    const live = { dl: parseLive(dl, now), dca: parseLive(dca, now) };
    let state = applyLive(previous ?? EMPTY_STATE, live, now);
    const [weather, history] = await Promise.all([
        now - state.weatherAt >= WEATHER_EVERY_MS
            ? attempt('weather', async () => parseWeather(await client.weather()))
            : null,
        needsBackfill(state, now) ? attempt('history', () => readHistory(client, now)) : null,
    ]);
    if (weather) state = { ...state, weather, weatherAt: now };
    if (needsBackfill(state, now)) state = { ...state, backfilledAt: now };
    if (history) state = applyHistory(state, history, now);
    await store.save(state, toSnapshot(state));
    log('info', 'poll.saved', {
        readings: live.dl.readings.length + live.dca.readings.length,
        backfilled: history !== null,
    });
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
