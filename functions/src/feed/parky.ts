import { z } from 'zod';

import type { DayCrowd } from '../../../shared/contract';
import { PARKY_RIDES } from './parky-rides';
import { encode, lenient, parseEntities, parseEnvelope } from './themeparks';
import { FeedError, type RawShowtimes, type Reading } from './types';

// Parky says it checks every few seconds, so an answer this old means that it has stopped.
const OLDEST_SECONDS = 900;
const OURS = new Map(Object.entries(PARKY_RIDES).map(([ours, theirs]) => [theirs, ours]));

const waitsEnvelope = z.object({
    data_status: z.literal('live'),
    data_age_seconds: z.number().max(OLDEST_SECONDS),
    rides: z.array(z.unknown()),
});
const waitEntry = z.object({
    ride_id: z.string(),
    status: lenient(z.string()),
    wait_minutes: lenient(z.number()),
});
const showsEnvelope = z.object({ shows: z.array(z.unknown()) });
const showEntry = z.object({
    name: z.string(),
    type: z.string(),
    times: z.array(z.object({ start_at: lenient(z.string()) })),
});
const crowdsEnvelope = z.object({ days: z.array(z.unknown()) });
const level = z.number().min(1).max(10).transform(Math.round);
const crowdEntry = z.object({
    date: z.iso.date(),
    crowd_level: level,
    level_low: level,
    level_high: level,
});

export function parseWaits(payload: unknown, now: number): Reading[] {
    const { rides } = parseEnvelope(waitsEnvelope, payload, 'Parky waits');
    return parseEntities(waitEntry, rides).flatMap(({ ride_id, status, wait_minutes }) => {
        const rideId = OURS.get(ride_id);
        return rideId ? [{ rideId, at: now, value: encode(status, wait_minutes) }] : [];
    });
}

export function parseShowtimes(payload: unknown): RawShowtimes[] {
    const { shows } = parseEnvelope(showsEnvelope, payload, 'Parky shows');
    return parseEntities(showEntry, shows).flatMap(({ name, type, times }) => {
        if (type === 'meet') return [];
        const starts = times
            .map(({ start_at }) => Date.parse(start_at ?? ''))
            .filter(Number.isFinite);
        return starts.length ? [{ name, starts }] : [];
    });
}

export function parseCrowds(payload: unknown): DayCrowd[] {
    const { days } = parseEnvelope(crowdsEnvelope, payload, 'Parky crowds');
    const known = parseEntities(crowdEntry, days);
    if (known.length === 0) throw new FeedError('No crowd levels from Parky');
    return known.map(({ date, crowd_level, level_low, level_high }) => {
        return { date, level: crowd_level, low: level_low, high: level_high };
    });
}
