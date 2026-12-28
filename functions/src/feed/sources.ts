import {
    NOT_OBSERVED,
    type DayCrowd,
    type Park,
    type ParkSnapshot,
    type Source,
} from '../../../shared/contract';
import { calendarDay } from '../../../shared/ride-rows';
import { RIDES } from '../../../shared/rides';

import { log } from '../log';
import type { Listing, ParkState } from '../park-state';
import type { FeedClient } from './client';
import { parseCrowds, parseShowtimes, parseWaits } from './parky';
import { parseLive } from './themeparks';
import { FeedError, type LiveResult, type Reading } from './types';

const [MINUTE, HOUR] = [60_000, 3_600_000];
// Parky allows a thousand requests a day without a key, and the waits alone need 576.
const LIST_EVERY_MS = 15 * MINUTE;
const LISTING_LASTS_MS = HOUR;
const CROWDS_EVERY_MS = 6 * HOUR;
const CROWDS_RETRY_MS = HOUR / 2;
// The poll does not run at exact times, so it must not miss its turn by a second.
const SLACK_MS = MINUTE;

// Everything saved is worth keeping even when one feed is down.
export async function attempt<T>(feed: string, read: () => Promise<T>): Promise<T | null> {
    try {
        return await read();
    } catch (err) {
        log('warn', 'poll.feed_failed', { feed, error: String(err) });
        return null;
    }
}

// Saving an empty answer would blank a whole park and call it up to date.
function known(park: Park, readings: readonly Reading[], source: string): readonly Reading[] {
    const reported = new Set(readings.map(({ rideId }) => rideId));
    if (!RIDES.some((ride) => ride.park === park && reported.has(ride.id))) {
        throw new FeedError(`No known rides from ${source} for ${park}`);
    }
    return readings;
}

function savedForecast({ forecast }: ParkState, park: Park): LiveResult['forecast'] {
    return new Map(
        RIDES.flatMap(({ id, park: its }) => {
            const points = its === park ? forecast[id] : undefined;
            return points ? [[id, points] as const] : [];
        }),
    );
}

// Parky's readings, with the other source's for any ride that Parky knows nothing of just now.
function filled(parky: readonly Reading[], backup: readonly Reading[]): readonly Reading[] {
    const seen = parky.filter(({ value }) => value !== NOT_OBSERVED);
    const ids = new Set(seen.map(({ rideId }) => rideId));
    return [...seen, ...backup.filter(({ rideId }) => !ids.has(rideId))];
}

async function listingFor(
    client: FeedClient,
    held: Listing | undefined,
    park: Park,
    now: number,
): Promise<Listing | undefined> {
    if (held && now - held.at < LIST_EVERY_MS - SLACK_MS) return held;
    const shows = await attempt('parky shows', async () =>
        parseShowtimes(await client.parkyShows(park)),
    );
    return shows ? { at: now, shows } : held;
}

export interface ParkReading extends LiveResult {
    readonly source: Source;
    readonly listing: Listing | undefined;
}

// Parky first, and ThemeParks.wiki for all that Parky lacks or cannot say.
export async function readPark(
    client: FeedClient,
    state: ParkState,
    park: Park,
    now: number,
): Promise<ParkReading> {
    const [parky, backup, listing] = await Promise.all([
        attempt('parky waits', async () =>
            known(park, parseWaits(await client.parkyWaits(park), now), 'Parky'),
        ),
        attempt('themeparks', async () => {
            const live = parseLive(await client.live(park), now);
            known(park, live.readings, 'ThemeParks.wiki');
            return live;
        }),
        listingFor(client, state.listings?.[park], park, now),
    ]);
    if (!parky && !backup) throw new FeedError(`Neither source could be read for ${park}`);
    const isFresh = listing && now - listing.at < LISTING_LASTS_MS && listing.shows.length > 0;
    return {
        source: parky ? 'parky' : 'themeparks',
        readings: parky ? filled(parky, backup?.readings ?? []) : (backup?.readings ?? []),
        forecast: backup?.forecast ?? savedForecast(state, park),
        showtimes: isFresh ? listing.shows : (backup?.showtimes ?? listing?.shows ?? []),
        listing,
    };
}

function merged(
    before: readonly DayCrowd[],
    next: readonly DayCrowd[],
    yesterday: string,
): readonly DayCrowd[] {
    const days = new Map([...before, ...next].map((day) => [day.date, day]));
    return [...days.values()]
        .filter(({ date }) => date >= yesterday)
        .sort((a, b) => a.date.localeCompare(b.date));
}

export async function readCrowds(
    client: FeedClient,
    state: ParkState,
    now: number,
): Promise<Pick<ParkState, 'crowds' | 'crowdsDueAt'>> {
    const yesterday = calendarDay(now - 24 * HOUR);
    const isDue = now >= (state.crowdsDueAt ?? 0) - SLACK_MS;
    const next = isDue
        ? await attempt('parky crowds', async () => {
              const [dl, dca] = await Promise.all(
                  (['dl', 'dca'] as const).map(async (park) =>
                      parseCrowds(await client.parkyCrowds(park)),
                  ),
              );
              return { dl: dl ?? [], dca: dca ?? [] };
          })
        : null;
    const held: ParkSnapshot['crowds'] = state.crowds;
    if (!held && !next) return isDue ? { crowdsDueAt: now + CROWDS_RETRY_MS } : {};
    const crowds = {
        dl: merged(held?.dl ?? [], next?.dl ?? [], yesterday),
        dca: merged(held?.dca ?? [], next?.dca ?? [], yesterday),
    };
    if (!isDue) return { crowds };
    return { crowds, crowdsDueAt: now + (next ? CROWDS_EVERY_MS : CROWDS_RETRY_MS) };
}
