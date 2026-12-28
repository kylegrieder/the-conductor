import type { Park, ParkSnapshot } from '../../shared/contract';
import { calendarDay } from '../../shared/ride-rows';

import type { FeedClient } from './feed/client';
import { toShows } from './feed/shows';
import { attempt, readCrowds, readPark } from './feed/sources';
import { parseHistory } from './feed/themeparks';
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

export interface Store {
    load(): Promise<ParkState | null>;
    save(state: ParkState, snapshot: ParkSnapshot): Promise<void>;
    snapshot(): Promise<string | null>;
}

export async function poll(client: FeedClient, store: Store, now: number): Promise<void> {
    const previous = (await store.load()) ?? EMPTY_STATE;
    const [dl, dca, crowds] = await Promise.all([
        readPark(client, previous, 'dl', now),
        readPark(client, previous, 'dca', now),
        readCrowds(client, previous, now),
    ]);
    let state: ParkState = {
        ...applyLive(previous, { dl, dca }, now),
        ...crowds,
        listings: { dl: dl.listing, dca: dca.listing },
        sources: { dl: dl.source, dca: dca.source },
    };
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
        readings: dl.readings.length + dca.readings.length,
        sources: state.sources,
        backfilled: history !== null,
    });
}

async function readHistory(client: FeedClient, now: number): Promise<HistoryInput> {
    const days = [...new Set([now - DAY_MS, now].map((at) => calendarDay(at)))];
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
