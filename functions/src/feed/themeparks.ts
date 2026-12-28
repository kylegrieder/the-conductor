import { z } from 'zod';

import {
    CALLED_OFF_MS,
    CLOSED,
    DOWN,
    NOT_OBSERVED,
    OPEN_NO_WAIT,
    type ForecastPoint,
} from '../../../shared/contract';
import { log } from '../log';
import { FeedError, type LiveResult, type RawShowtimes, type Reading } from './types';

// A bad optional field falls back to undefined so it cannot take the ride's wait down with it.
export const lenient = <T extends z.ZodType>(schema: T) => schema.nullish().catch(undefined);

const stateShape = {
    status: lenient(z.string()),
    queue: lenient(z.object({ STANDBY: lenient(z.object({ waitTime: lenient(z.number()) })) })),
    showtimes: lenient(z.array(z.unknown())),
};
const identityShape = { id: z.string(), name: z.string(), entityType: z.string() };

const liveEntity = z.object({
    ...identityShape,
    ...stateShape,
    forecast: lenient(z.array(z.unknown())),
});
const historyEntity = z.object({
    ...identityShape,
    opening: z.unknown().optional(),
    history: lenient(z.array(z.unknown())),
});
const historyRow = z.object({ time: z.string(), ...stateShape });
const showtime = z.object({ startTime: z.string() });
const forecastEntry = z.object({ time: z.string(), waitTime: z.number().nonnegative() });

const liveEnvelope = z.object({ liveData: z.array(z.unknown()) });
const historyEnvelope = z.object({ entities: z.array(z.unknown()) });

const isWait = (wait: number | null | undefined): wait is number =>
    typeof wait === 'number' && Number.isFinite(wait) && wait >= 0;

export function encode(status: string | null | undefined, wait: number | null | undefined): number {
    switch (status) {
        case 'OPERATING':
            return isWait(wait) ? Math.round(wait) : OPEN_NO_WAIT;
        case 'DOWN':
            return DOWN;
        case 'CLOSED':
        case 'REFURBISHMENT':
            return CLOSED;
        default:
            return NOT_OBSERVED;
    }
}

export function parseEnvelope<T>(schema: z.ZodType<T>, payload: unknown, feed: string): T {
    const result = schema.safeParse(payload);
    if (!result.success) {
        throw new FeedError(`Unexpected ${feed} payload`, { cause: result.error });
    }
    return result.data;
}

export function parseEntities<T>(schema: z.ZodType<T>, items: readonly unknown[]): T[] {
    return items.flatMap((item) => {
        const result = schema.safeParse(item);
        if (result.success) return [result.data];
        const fields = result.error.issues.map((issue) => issue.path.join('.'));
        log('warn', 'feed.entity_skipped', { fields });
        return [];
    });
}

function parseStarts(items: readonly unknown[] | null | undefined): number[] {
    return (items ?? []).flatMap((item) => {
        const result = showtime.safeParse(item);
        if (!result.success) return [];
        const at = Date.parse(result.data.startTime);
        return Number.isFinite(at) ? [at] : [];
    });
}

function parseForecast(items: readonly unknown[] | null | undefined): ForecastPoint[] {
    const points = (items ?? []).flatMap((item) => {
        const result = forecastEntry.safeParse(item);
        if (!result.success) return [];
        const at = Date.parse(result.data.time);
        return Number.isFinite(at) ? [{ at, wait: Math.round(result.data.waitTime) }] : [];
    });
    return points.sort((a, b) => a.at - b.at);
}

export function parseLive(payload: unknown, now: number): LiveResult {
    const { liveData } = parseEnvelope(liveEnvelope, payload, 'live');
    const readings: Reading[] = [];
    const forecast = new Map<string, readonly ForecastPoint[]>();
    const showtimes: RawShowtimes[] = [];

    for (const entity of parseEntities(liveEntity, liveData)) {
        if (entity.entityType === 'ATTRACTION') {
            const value = encode(entity.status, entity.queue?.STANDBY?.waitTime);
            readings.push({ rideId: entity.id, at: now, value });
            const points = parseForecast(entity.forecast);
            if (points.length > 0) forecast.set(entity.id, points);
        } else if (entity.entityType === 'SHOW') {
            const starts = parseStarts(entity.showtimes);
            if (starts.length > 0) showtimes.push({ name: entity.name, starts });
        }
    }
    return { readings, forecast, showtimes };
}

function parseRows(items: readonly unknown[]) {
    return items.flatMap((item) => {
        const result = historyRow.safeParse(item);
        if (!result.success) return [];
        const at = Date.parse(result.data.time);
        return Number.isFinite(at) ? [{ ...result.data, at }] : [];
    });
}

// A start counts only if the listing around then still had it, because cancelled shows drop out.
function keptStarts(rows: ReturnType<typeof parseRows>): number[] {
    const listings = rows
        .flatMap(({ at, showtimes }) => (showtimes ? [{ at, starts: parseStarts(showtimes) }] : []))
        .sort((a, b) => a.at - b.at);
    const starts = new Set(listings.flatMap((listing) => listing.starts));
    return [...starts].filter((start) => {
        const last = listings.findLast(({ at }) => at <= start + CALLED_OFF_MS) ?? listings[0];
        return last?.starts.includes(start);
    });
}

export function parseHistory(payload: unknown): Pick<LiveResult, 'readings' | 'showtimes'> {
    const { entities } = parseEnvelope(historyEnvelope, payload, 'history');
    const readings: Reading[] = [];
    const showtimes: RawShowtimes[] = [];

    for (const entity of parseEntities(historyEntity, entities)) {
        const rows = parseRows([entity.opening, ...(entity.history ?? [])]);
        if (entity.entityType === 'ATTRACTION') {
            for (const row of rows) {
                const value = encode(row.status, row.queue?.STANDBY?.waitTime);
                readings.push({ rideId: entity.id, at: row.at, value });
            }
        } else if (entity.entityType === 'SHOW') {
            const starts = keptStarts(rows);
            if (starts.length > 0) {
                showtimes.push({ name: entity.name, starts: starts.sort((a, b) => a - b) });
            }
        }
    }
    return { readings: readings.sort((a, b) => a.at - b.at), showtimes };
}

export function futurePoints(points: readonly ForecastPoint[], end: number): ForecastPoint[] {
    return points.filter((point) => point.at > end);
}
