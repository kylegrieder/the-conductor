import {
    CALLED_OFF_MS,
    NOT_OBSERVED,
    type DayCrowd,
    type Park,
    type Source,
} from '../../../shared/contract';
import { parkDay } from '../../../shared/ride-rows';
import { RIDES } from '../../../shared/rides';

import { log } from '../log';
import type { Listing, ParkState } from '../park-state';
import type { FeedClient } from './client';
import { parseCrowds, parseShowtimes, parseWaits } from './parky';
import { parseLive } from './themeparks';
import { FeedError, type LiveResult, type MergedLive, type Reading } from './types';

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

// Parky lists a ride even when it knows nothing of it just now.
function knownToParky(park: Park, payload: unknown, now: number): readonly Reading[] {
    const seen = parseWaits(payload, now).filter(({ value }) => value !== NOT_OBSERVED);
    return known(park, seen, 'Parky');
}

function filled(parky: readonly Reading[], backup: readonly Reading[]): readonly Reading[] {
    const ids = new Set(parky.map(({ rideId }) => rideId));
    return [...parky, ...backup.filter(({ rideId }) => !ids.has(rideId))];
}

async function listingFor(
    client: FeedClient,
    { listings, shows }: ParkState,
    park: Park,
    now: number,
): Promise<Listing> {
    const held = listings?.[park] ?? { at: 0, triedAt: 0, shows: [] };
    // A show called off late has to be noticed before its start is taken as proof that it ran.
    const hasJustStarted = shows.some(
        (show) => show.park === park && show.at <= now && show.at > now - CALLED_OFF_MS,
    );
    if (!hasJustStarted && now - held.triedAt < LIST_EVERY_MS - SLACK_MS) return held;
    const next = await attempt('parky shows', async () =>
        parseShowtimes(await client.parkyShows(park)),
    );
    return next ? { at: now, triedAt: now, shows: next } : { ...held, triedAt: now };
}

export interface ParkReading extends MergedLive {
    readonly source: Source;
    readonly listing: Listing;
}

// Parky first, and ThemeParks.wiki for all that Parky lacks or cannot say.
export async function readPark(
    client: FeedClient,
    state: ParkState,
    park: Park,
    now: number,
): Promise<ParkReading> {
    const [parky, backup, listing] = await Promise.all([
        attempt('parky waits', async () => knownToParky(park, await client.parkyWaits(park), now)),
        attempt('themeparks', async () => {
            const live = parseLive(await client.live(park), now);
            known(park, live.readings, 'ThemeParks.wiki');
            return live;
        }),
        listingFor(client, state, park, now),
    ]);
    if (!parky && !backup) throw new FeedError(`Neither source could be read for ${park}`);
    const isFresh = now - listing.at < LISTING_LASTS_MS && listing.shows.length > 0;
    return {
        source: parky ? 'parky' : 'themeparks',
        readings: parky ? filled(parky, backup?.readings ?? []) : (backup?.readings ?? []),
        forecast: backup?.forecast ?? savedForecast(state, park),
        showtimes: isFresh ? listing.shows : backup?.showtimes,
        listing,
    };
}

function merged(
    before: readonly DayCrowd[],
    next: readonly DayCrowd[],
    oldest: string,
): readonly DayCrowd[] {
    const days = new Map([...before, ...next].map((day) => [day.date, day]));
    return [...days.values()]
        .filter(({ date }) => date >= oldest)
        .sort((a, b) => a.date.localeCompare(b.date));
}

export async function readCrowds(
    client: FeedClient,
    state: ParkState,
    now: number,
): Promise<Pick<ParkState, 'crowds' | 'crowdsDueAt'>> {
    // The timeline goes back a day, and its small hours belong to the day before that.
    const oldest = parkDay(now - 24 * HOUR);
    const isDue = now >= (state.crowdsDueAt ?? 0) - SLACK_MS;
    const read = async (park: Park) =>
        isDue
            ? attempt('parky crowds', async () => parseCrowds(await client.parkyCrowds(park)))
            : null;
    const [dl, dca] = await Promise.all([read('dl'), read('dca')]);
    const wait = dl && dca ? CROWDS_EVERY_MS : CROWDS_RETRY_MS;
    const due = isDue ? { crowdsDueAt: now + wait } : {};
    if (!state.crowds && !dl && !dca) return due;
    const crowds = {
        dl: merged(state.crowds?.dl ?? [], dl ?? [], oldest),
        dca: merged(state.crowds?.dca ?? [], dca ?? [], oldest),
    };
    return { crowds, ...due };
}
