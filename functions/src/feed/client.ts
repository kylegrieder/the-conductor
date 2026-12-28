import { z } from 'zod';

import type { Park } from '../../../shared/contract';
import { log } from '../log';
import type { Span } from '../series';
import { FeedError } from './types';

const THEMEPARKS = 'https://api.themeparks.wiki/v1/entity';
const PARK_IDS: Readonly<Record<Park, string>> = {
    dl: '7340550b-c14d-4def-80bb-acdb51d49a66',
    dca: '832fcd51-ea19-4e77-85c7-75d5843b127c',
};
const PARKY = 'https://api.parkypass.com/v1';
const CROWD_DAYS = 30;
const WEATHER =
    'https://api.open-meteo.com/v1/forecast?latitude=33.81&longitude=-117.92' +
    '&hourly=temperature_2m,cloud_cover,precipitation&temperature_unit=fahrenheit' +
    '&timeformat=unixtime&past_days=1&forecast_days=2';
const TRAFFIC = 'https://cwwp2.dot.ca.gov/data/d12/tt/ttStatusD12.json';
const TIMEOUT_MS = 10_000;

const coverage = z.object({
    knownGaps: z.array(z.object({ from: z.string(), to: z.string() })),
});

export interface FeedClient {
    parkyWaits(park: Park): Promise<unknown>;
    parkyShows(park: Park): Promise<unknown>;
    parkyCrowds(park: Park): Promise<unknown>;
    live(park: Park): Promise<unknown>;
    history(park: Park, date: string): Promise<unknown>;
    knownGaps(park: Park): Promise<readonly Span[]>;
    weather(): Promise<unknown>;
    traffic(): Promise<unknown>;
}

// Too many requests to make without a key, so there is no client for them then.
export interface RideDataClient {
    bestTimes(parkyRide: string, date: 'today' | 'tomorrow'): Promise<unknown>;
    outages(parkyRide: string): Promise<unknown>;
    reliability(park: Park): Promise<unknown>;
    lanes(park: Park): Promise<unknown>;
}

export function createFeedClient(
    fetcher: typeof fetch = fetch,
    parkyKey: string | null = null,
    themeparksKey: string | null = null,
): FeedClient & { readonly rideData: RideDataClient | null } {
    async function read(
        url: string,
        headers: Readonly<Record<string, string>> | null = null,
        orWithout = true,
    ): Promise<unknown> {
        const { host, pathname } = new URL(url);
        try {
            const response = await fetcher(url, {
                signal: AbortSignal.timeout(TIMEOUT_MS),
                ...(headers && { headers }),
            });
            // A revoked key is turned away outright, where no key at all is still answered.
            if (headers && orWithout && response.status === 401) {
                log('warn', 'poll.key_refused', { host });
                return await read(url);
            }
            if (!response.ok) throw new FeedError(`${response.status} from ${pathname}`);
            return await response.json();
        } catch (err) {
            if (err instanceof FeedError) throw err;
            throw new FeedError(`Could not read ${pathname}`, { cause: err });
        }
    }

    const asParky = parkyKey ? { Authorization: `Bearer ${parkyKey}` } : null;
    const asThemeparks = themeparksKey ? { 'X-API-Key': themeparksKey } : null;
    const parky = (path: string) => read(`${PARKY}/parks/${path}`, asParky);
    const withKey = (path: string) => read(`${PARKY}/${path}`, asParky, false);
    const rideData: RideDataClient = {
        bestTimes: (ride, date) => withKey(`rides/${ride}/best-times?date=${date}`),
        outages: (ride) => withKey(`rides/${ride}/outages?days=30`),
        reliability: (park) => withKey(`parks/${park}/reliability`),
        lanes: (park) => withKey(`parks/${park}/lightning-lane`),
    };

    return {
        rideData: parkyKey === null ? null : rideData,
        parkyWaits: (park) => parky(`${park}/waits`),
        parkyShows: (park) => parky(`${park}/showtimes`),
        parkyCrowds: (park) => parky(`${park}/crowds?days=${CROWD_DAYS}`),
        live: (park) => read(`${THEMEPARKS}/${PARK_IDS[park]}/live`),
        history: (park, date) =>
            read(`${THEMEPARKS}/${PARK_IDS[park]}/history?date=${date}`, asThemeparks),
        weather: () => read(WEATHER),
        traffic: () => read(TRAFFIC),
        async knownGaps(park) {
            const payload = await read(`${THEMEPARKS}/${PARK_IDS[park]}/history/coverage`);
            const parsed = coverage.safeParse(payload);
            if (!parsed.success) {
                throw new FeedError('Unexpected coverage payload', { cause: parsed.error });
            }
            return parsed.data.knownGaps
                .map((gap) => ({ from: Date.parse(gap.from), to: Date.parse(gap.to) }))
                .filter((gap) => gap.to > gap.from);
        },
    };
}
