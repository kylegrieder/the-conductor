import {
    CALLED_OFF_MS,
    NOT_OBSERVED,
    SAMPLES,
    STEP_MS,
    type DayCrowd,
    type ForecastPoint,
    type Park,
    type ParkSnapshot,
    type Show,
    type Source,
    type WeatherHour,
} from '../../shared/contract';
import { RIDES } from '../../shared/rides';

import { toShows } from './feed/shows';
import { futurePoints } from './feed/themeparks';
import type { MergedLive, RawShowtimes, Reading } from './feed/types';
import {
    buildSeries,
    extendSpans,
    hasGap,
    mergeSpans,
    subtractSpans,
    type Span,
    type TimedValue,
} from './series';

const HOUR_MS = 3_600_000;
const WINDOW_MS = (SAMPLES - 1) * STEP_MS;
const KEEP_MS = 48 * HOUR_MS;
const HISTORY_LAG_MS = HOUR_MS;
const BACKFILL_RETRY_MS = HOUR_MS / 2;

export interface ParkState {
    readonly updatedAt: number;
    readonly backfilledAt: number;
    readonly weatherAt: number;
    readonly readings: Readonly<Record<string, readonly TimedValue[]>>;
    readonly spans: readonly Span[];
    readonly shows: readonly Show[];
    readonly weather: readonly WeatherHour[];
    readonly forecast: Readonly<Record<string, readonly ForecastPoint[]>>;
    // Missing from states saved before traffic was read.
    readonly traffic?: readonly TimedValue[];
    // Missing from states saved before Parky was read.
    readonly listings?: Partial<Readonly<Record<Park, Listing>>>;
    readonly crowds?: Readonly<Record<Park, readonly DayCrowd[]>>;
    readonly crowdsDueAt?: number;
    readonly sources?: Readonly<Record<Park, Source>>;
}

// The shows that Parky listed when it last answered.
export interface Listing {
    readonly at: number;
    readonly triedAt: number;
    readonly shows: readonly RawShowtimes[];
}

export interface HistoryInput {
    readonly readings: readonly Reading[];
    readonly shows: readonly Show[];
    readonly gaps: readonly Span[];
}

export const EMPTY_STATE: ParkState = {
    updatedAt: 0,
    backfilledAt: 0,
    weatherAt: 0,
    readings: {},
    spans: [],
    shows: [],
    weather: [],
    forecast: {},
};

export function applyLive(
    state: ParkState,
    live: Readonly<Record<Park, MergedLive>>,
    now: number,
): ParkState {
    if (now <= state.updatedAt) return state;
    const values = new Map(
        [...live.dl.readings, ...live.dca.readings].map((reading) => [
            reading.rideId,
            reading.value,
        ]),
    );
    const readings = Object.fromEntries(
        RIDES.map(({ id }) => {
            const known = state.readings[id] ?? [];
            // A ride missing from the feed is unknown, so its last wait must not carry on.
            const value = values.get(id) ?? NOT_OBSERVED;
            return [id, valueAt(known, now) === value ? known : [...known, [now, value] as const]];
        }),
    );
    const announced = (['dl', 'dca'] as const).flatMap((park) => {
        const { showtimes } = live[park];
        // With no list to go by, the shows already known are the best there is.
        if (!showtimes) return state.shows.filter((show) => show.park === park);
        return toShows(showtimes, park);
    });
    const forecast = Object.fromEntries([...live.dl.forecast, ...live.dca.forecast]);
    return prune(
        {
            ...state,
            updatedAt: now,
            readings,
            spans: extendSpans(state.spans, now),
            shows: uniqueShows([
                ...state.shows.filter((show) => show.at <= now - CALLED_OFF_MS),
                ...announced,
            ]),
            forecast,
        },
        now,
    );
}

export function applyTraffic(state: ParkState, mph: number | null, now: number): ParkState {
    const known = [...(state.traffic ?? [])];
    const [before, latest] = state.spans.slice(-2);
    // Ride history can fill an outage, but nothing records what the traffic did.
    if (before && latest?.from === now) known.push([before.to + 1, NOT_OBSERVED]);
    const value = mph ?? NOT_OBSERVED;
    if (valueAt(known, now) !== value) known.push([now, value]);
    return { ...state, traffic: known };
}

export function needsBackfill(state: ParkState, now: number): boolean {
    return (
        now - state.backfilledAt >= BACKFILL_RETRY_MS &&
        hasGap(state.spans, now - WINDOW_MS, now - HISTORY_LAG_MS)
    );
}

export function applyHistory(state: ParkState, history: HistoryInput, now: number): ParkState {
    const window = { from: now - WINDOW_MS, to: now - HISTORY_LAG_MS };
    const holes = subtractSpans(window, [...state.spans, ...history.gaps]);
    const past = Map.groupBy(history.readings, (reading) => reading.rideId);
    const readings = Object.fromEntries(
        RIDES.map(({ id }) => {
            const recorded = (past.get(id) ?? []).map(({ at, value }) => [at, value] as const);
            return [id, fillHoles(state.readings[id] ?? [], recorded, holes, state.spans)];
        }),
    );
    const shows = history.shows.filter((show) => show.at <= now);
    return prune(
        {
            ...state,
            readings,
            spans: mergeSpans([...state.spans, ...holes]),
            shows: uniqueShows([...state.shows, ...shows]),
        },
        now,
    );
}

export function toSnapshot(state: ParkState): ParkSnapshot {
    const end = state.updatedAt;
    return {
        version: 1,
        end,
        stepMs: STEP_MS,
        updatedAt: end,
        rides: RIDES.map(({ id }) => ({
            id,
            series: buildSeries(state.readings[id] ?? [], state.spans, end),
        })),
        shows: state.shows,
        weather: state.weather,
        traffic: buildSeries(state.traffic ?? [], state.spans, end),
        ...(state.crowds && { crowds: state.crowds }),
        ...(state.sources && { sources: state.sources }),
        forecast: RIDES.flatMap(({ id }) => {
            const points = futurePoints(state.forecast[id] ?? [], end);
            return points.length > 0 ? [{ id, points }] : [];
        }),
    };
}

function fillHoles(
    live: readonly TimedValue[],
    recorded: readonly TimedValue[],
    holes: readonly Span[],
    spans: readonly Span[],
): TimedValue[] {
    const seen = (at: number) => spans.some((span) => at >= span.from && at <= span.to);
    const added = holes.flatMap((hole) => {
        const start = seen(hole.from) ? hole.from + 1 : hole.from;
        const inside = recorded.filter(([at]) => at > start && at < hole.to);
        return [[start, valueAt(recorded, start)] as const, ...inside];
    });
    // An unchanged wait isn't stored again after an outage, so old history would run on into it.
    const resumed = spans.map(({ from }) => [from, valueAt(live, from)] as const);
    const byTime = new Map([...added, ...live, ...resumed]);
    return [...byTime].sort((a, b) => a[0] - b[0]);
}

function valueAt(readings: readonly TimedValue[], at: number): number {
    return readings.findLast(([time]) => time <= at)?.[1] ?? NOT_OBSERVED;
}

function uniqueShows(shows: readonly Show[]): Show[] {
    const byKey = new Map(shows.map((show) => [`${show.park}|${show.name}|${show.at}`, show]));
    return [...byKey.values()].sort((a, b) => a.at - b.at);
}

function prune(state: ParkState, now: number): ParkState {
    const cutoff = now - KEEP_MS;
    const recent = (known: readonly TimedValue[]) =>
        known.slice(
            Math.max(
                known.findLastIndex(([at]) => at <= cutoff),
                0,
            ),
        );
    const readings = Object.fromEntries(
        Object.entries(state.readings).map(([id, known]) => [id, recent(known)]),
    );
    return {
        ...state,
        readings,
        traffic: recent(state.traffic ?? []),
        spans: state.spans.filter((span) => span.to >= cutoff),
        shows: state.shows.filter((show) => show.at >= cutoff),
    };
}
