import { z } from 'zod';

import type { Park } from '../../../shared/contract';
import type {
    DayHours,
    HourWait,
    Lane,
    ParkLanes,
    ParkReliability,
    RideData,
    RideRecord,
} from '../../../shared/ride-data';
import { calendarDay, clockAt } from '../../../shared/ride-rows';
import { RIDES } from '../../../shared/rides';

import type { RideDataClient } from './client';
import { oursFor, PARKY_RIDES } from './parky-rides';
import { attempt } from './sources';
import { lenient, parseEntities, parseEnvelope } from './themeparks';

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];
const RELIABILITY_EVERY_MS = HOUR;
const RECORD_EVERY_MS = 4 * HOUR;
// Each ride takes three requests, so they take turns.
const RIDES_AT_ONCE = 4;
const SLACK_MS = MINUTE;
export const DAYS_KEPT = 30;
const OPEN_HOURS = 16;
const PARKS: readonly Park[] = ['dl', 'dca'];

const hour = z.number().int().min(0).max(24);
const minutes = z.number().nonnegative();
const bestTimes = z.object({
    date: z.iso.date(),
    predicted_hours: lenient(z.array(z.unknown())),
    typical_hours: lenient(z.array(z.unknown())),
    disney_forecast: lenient(z.object({ hours: z.array(z.unknown()) })),
});
const predicted = z.object({
    hour,
    predicted_wait_minutes: minutes,
    park_closed: lenient(z.boolean()),
});
const forecast = z.object({ hour, wait_minutes: minutes });
const typical = z.object({ hour, typical_wait_minutes: minutes });
const outagesEnvelope = z.object({ outages: z.array(z.unknown()) });
const outage = z.object({ started_at: z.iso.datetime(), ended_at: z.iso.datetime().nullish() });
const reliabilityEnvelope = z.object({ rides: z.array(z.unknown()) });
const reliable = z.object({
    ride_id: z.string(),
    uptime_pct: z.number().min(0).max(100),
    outages_per_day: minutes,
    // Null for a ride that never stopped.
    average_outage_minutes: minutes.nullable(),
});
const lanesEnvelope = z.object({
    live_data_status: z.literal('live'),
    prices: z.array(z.unknown()),
    rides: z.array(z.unknown()),
});
const product = z.object({ product: z.string(), price: minutes });
const laneEntry = z.object({
    ride_id: z.string(),
    lightning_lane: z.object({
        type: z.enum(['multi_pass', 'single_pass']),
        state: z.string(),
        return_start: z.iso.datetime().nullish(),
        price: z.object({ amount: minutes }).nullish(),
    }),
});

// Parky's own forecast first, then Disney's, and what is usual on that weekday failing both.
export function parseHours(payload: unknown): DayHours {
    const day = parseEnvelope(bestTimes, payload, 'Parky best times');
    const choices: HourWait[][] = [
        parseEntities(predicted, day.predicted_hours ?? [])
            .filter(({ park_closed }) => !park_closed)
            .map(({ hour: at, predicted_wait_minutes: wait }) => ({ hour: at, wait })),
        parseEntities(forecast, day.disney_forecast?.hours ?? []).map(
            ({ hour: at, wait_minutes: wait }) => ({ hour: at, wait }),
        ),
        parseEntities(typical, day.typical_hours ?? []).map(
            ({ hour: at, typical_wait_minutes: wait }) => ({ hour: at, wait }),
        ),
    ];
    // A forecast that the park is shut all day is an answer too.
    const isForecast = (day.predicted_hours?.length ?? 0) > 0;
    const hours = isForecast ? choices[0] : choices.find((known) => known.length > 0);
    return {
        date: day.date,
        hours: (hours ?? []).map(({ hour: at, wait }) => ({ hour: at, wait: Math.round(wait) })),
    };
}

function openingOf(date: string): number {
    const winter = Date.parse(`${date}T08:00:00-08:00`);
    return clockAt(winter).startsWith('8:') ? winter : winter - HOUR;
}

function daysTo(date: string): string[] {
    const last = Date.parse(`${date}T12:00:00Z`);
    return Array.from({ length: DAYS_KEPT }, (_, i) =>
        new Date(last - (DAYS_KEPT - 1 - i) * DAY).toISOString().slice(0, 10),
    );
}

// Parky counts a ride that broke down at closing time as down all night.
export function parseDown(
    payload: unknown,
    now: number,
): Required<Pick<RideRecord, 'down' | 'downTo'>> {
    const { outages } = parseEnvelope(outagesEnvelope, payload, 'Parky outages');
    const spans = parseEntities(outage, outages).map(({ started_at, ended_at }) => ({
        from: Date.parse(started_at),
        to: ended_at ? Date.parse(ended_at) : now,
    }));
    const downTo = calendarDay(now);
    const down = daysTo(downTo).map((date) => {
        const opens = openingOf(date);
        const shuts = opens + OPEN_HOURS * HOUR;
        const lost = spans.map(({ from, to }) => Math.min(to, shuts) - Math.max(from, opens));
        return Math.round(lost.reduce((sum, ms) => sum + Math.max(ms, 0), 0) / MINUTE);
    });
    return { downTo, down };
}

export function parseReliability(payload: unknown, now: number): ParkReliability {
    const { rides } = parseEnvelope(reliabilityEnvelope, payload, 'Parky reliability');
    const known = parseEntities(reliable, rides).flatMap((ride) => {
        const id = oursFor(ride.ride_id);
        const [upPercent, minutesEach] = [ride.uptime_pct, ride.average_outage_minutes ?? 0];
        return id ? [[id, { upPercent, perDay: ride.outages_per_day, minutesEach }] as const] : [];
    });
    return { at: now, rides: Object.fromEntries(known) };
}

// Nothing is said of a lane in any other state, because only "finished" means gone for the day.
function laneOf({ lightning_lane: lane }: z.infer<typeof laneEntry>): Lane | undefined {
    const isLeft = lane.state === 'AVAILABLE' && lane.return_start;
    if (!isLeft && lane.state !== 'FINISHED') return undefined;
    return {
        kind: lane.type === 'single_pass' ? 'single' : 'multi',
        ...(isLeft && { returnAt: Date.parse(isLeft) }),
        ...(lane.price && { price: lane.price.amount }),
    };
}

export function parseLanes(payload: unknown, now: number): ParkLanes {
    const { prices, rides } = parseEnvelope(lanesEnvelope, payload, 'Parky Lightning Lanes');
    const pass = parseEntities(product, prices).find((entry) => entry.product === 'multi_pass');
    const known = parseEntities(laneEntry, rides).flatMap((entry) => {
        const id = oursFor(entry.ride_id);
        const lane = laneOf(entry);
        return id && lane ? [[id, lane] as const] : [];
    });
    return {
        at: now,
        ...(pass && { multiPassPrice: pass.price }),
        rides: Object.fromEntries(known),
    };
}

async function readRecord(
    client: RideDataClient,
    id: string,
    before: RideRecord | undefined,
    now: number,
): Promise<readonly [string, RideRecord]> {
    const theirs = PARKY_RIDES[id] ?? id;
    const hours = (day: 'today' | 'tomorrow') =>
        attempt('parky best times', async () => parseHours(await client.bestTimes(theirs, day)));
    const [today, tomorrow, down] = await Promise.all([
        hours('today'),
        hours('tomorrow'),
        attempt('parky outages', async () => parseDown(await client.outages(theirs), now)),
    ]);
    const read = [today, tomorrow].filter((day) => day !== null);
    const days = new Map([...(before?.days ?? []), ...read].map((day) => [day.date, day]));
    const isOver = ({ date }: DayHours) => date < calendarDay(now);
    return [
        id,
        {
            ...before,
            ...down,
            // Counted as read even after a failure, or one bad ride would hold up the rest.
            at: now,
            days: [...days.values()].filter((day) => !isOver(day)),
        },
    ];
}

export async function readRideData(
    client: RideDataClient,
    previous: RideData,
    now: number,
): Promise<RideData> {
    const due = RIDES.map(({ id }) => ({ id, at: previous.records[id]?.at ?? 0 }))
        .filter(({ at }) => now - at >= RECORD_EVERY_MS - SLACK_MS)
        .sort((a, b) => a.at - b.at)
        .slice(0, RIDES_AT_ONCE);
    const park = async (name: Park) => {
        const held = previous.reliability[name];
        const isDue = now - (held?.at ?? 0) >= RELIABILITY_EVERY_MS - SLACK_MS;
        const [lanes, reliability] = await Promise.all([
            attempt('parky lanes', async () => parseLanes(await client.lanes(name), now)),
            isDue
                ? attempt('parky reliability', async () =>
                      parseReliability(await client.reliability(name), now),
                  )
                : null,
        ]);
        return { lanes: lanes ?? previous.lanes[name], reliability: reliability ?? held };
    };
    const [parks, records] = await Promise.all([
        Promise.all(PARKS.map(async (name) => [name, await park(name)] as const)),
        Promise.all(due.map(({ id }) => readRecord(client, id, previous.records[id], now))),
    ]);
    return {
        version: 1,
        records: { ...previous.records, ...Object.fromEntries(records) },
        lanes: Object.fromEntries(parks.flatMap(([n, { lanes }]) => (lanes ? [[n, lanes]] : []))),
        reliability: Object.fromEntries(
            parks.flatMap(([n, { reliability }]) => (reliability ? [[n, reliability]] : [])),
        ),
    };
}
