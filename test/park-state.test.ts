import { describe, expect, it } from 'vitest';

import type { LiveResult } from '../functions/src/feed/types';
import {
    applyHistory,
    applyLive,
    EMPTY_STATE,
    needsBackfill,
    toSnapshot,
    type ParkState,
} from '../functions/src/park-state';
import { NOT_OBSERVED, STEP_MS, type Park } from '../shared/contract';
import { RIDES } from '../shared/rides';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NOW = Date.parse('2026-07-15T21:00:00Z');
const RIDE = RIDES.find((ride) => ride.park === 'dl')?.id ?? '';
const OTHER = RIDES.find((ride) => ride.park === 'dca')?.id ?? '';

function live(
    at: number,
    wait: number,
    over: Partial<LiveResult> = {},
): Readonly<Record<Park, LiveResult>> {
    const empty: LiveResult = { readings: [], forecast: new Map(), showtimes: [] };
    return {
        dl: { ...empty, readings: [{ rideId: RIDE, at, value: wait }], ...over },
        dca: empty,
    };
}

function watch(state: ParkState, from: number, to: number, wait: number): ParkState {
    let next = state;
    for (let at = from; at <= to; at += STEP_MS) next = applyLive(next, live(at, wait), at);
    return next;
}

function series(state: ParkState, id = RIDE): readonly number[] {
    return toSnapshot(state).rides.find((ride) => ride.id === id)?.series ?? [];
}

const sampleAt = (state: ParkState, at: number) =>
    series(state)[288 - (state.updatedAt - at) / STEP_MS];
const history = (value: number, at: number, gaps: { from: number; to: number }[] = []) => ({
    readings: [{ rideId: RIDE, at, value }],
    shows: [],
    gaps,
});

describe('applyLive', () => {
    it('serves every ride after the first read', () => {
        const snapshot = toSnapshot(applyLive(EMPTY_STATE, live(NOW, 25), NOW));
        expect(snapshot.rides).toHaveLength(RIDES.length);
        expect(snapshot).toMatchObject({ version: 1, end: NOW, updatedAt: NOW });
        expect(snapshot.rides.find((ride) => ride.id === RIDE)?.series.at(-1)).toBe(25);
    });

    it('gives an unseen ride 289 samples of no data', () => {
        const state = applyLive(EMPTY_STATE, live(NOW, 25), NOW);
        expect(series(state, OTHER)).toEqual(Array(289).fill(NOT_OBSERVED));
    });

    it('stores a reading only when it changes', () => {
        expect(watch(EMPTY_STATE, NOW - HOUR, NOW, 25).readings[RIDE]).toHaveLength(1);
    });

    it('does not stretch the last wait of a ride that left the feed', () => {
        const before = watch(EMPTY_STATE, NOW - HOUR, NOW - STEP_MS, 25);
        const after = applyLive(before, live(NOW, 25, { readings: [] }), NOW);
        expect(series(after).at(-1)).toBe(NOT_OBSERVED);
        expect(series(after).at(-2)).toBe(25);
    });

    it('ignores a run that is older than the last one', () => {
        const state = applyLive(EMPTY_STATE, live(NOW, 25), NOW);
        expect(applyLive(state, live(NOW - MINUTE, 90), NOW - MINUTE)).toBe(state);
    });

    it('drops a show called off minutes after it was due to begin', () => {
        const minute = 60_000;
        const shows = [{ name: 'Fantasmic!', starts: [NOW + minute] }];
        const before = applyLive(EMPTY_STATE, live(NOW, 5, { showtimes: shows }), NOW);
        const at = NOW + 8 * minute;
        expect(toSnapshot(applyLive(before, live(at, 5), at)).shows).toEqual([]);
        expect(
            toSnapshot(applyLive(before, live(at, 5, { showtimes: shows }), at)).shows,
        ).toHaveLength(1);
    });

    it('shows an outage as no data', () => {
        const before = watch(EMPTY_STATE, NOW - 6 * HOUR, NOW - 3 * HOUR, 40);
        const state = applyLive(before, live(NOW, 40), NOW);
        expect(sampleAt(state, NOW - 3 * HOUR)).toBe(40);
        expect(sampleAt(state, NOW - 2 * HOUR)).toBe(NOT_OBSERVED);
        expect(series(state).at(-1)).toBe(40);
    });

    it('drops a cancelled show but keeps one that has started', () => {
        const starts = [NOW - HOUR, NOW + HOUR];
        const shows = [{ name: 'Fantasmic!', starts }];
        const first = applyLive(EMPTY_STATE, live(NOW, 5, { showtimes: shows }), NOW);
        expect(toSnapshot(first).shows).toHaveLength(2);
        const second = applyLive(first, live(NOW + STEP_MS, 5), NOW + STEP_MS);
        expect(toSnapshot(second).shows.map((show) => show.at)).toEqual([NOW - HOUR]);
    });

    it('replaces the forecast at every read and leaves out hours that have passed', () => {
        const forecast = new Map([
            [
                RIDE,
                [
                    { at: NOW, wait: 5 },
                    { at: NOW + HOUR, wait: 30 },
                ],
            ],
        ]);
        const first = applyLive(EMPTY_STATE, live(NOW, 5, { forecast }), NOW);
        expect(toSnapshot(first).forecast).toEqual([
            { id: RIDE, points: [{ at: NOW + HOUR, wait: 30 }] },
        ]);
        const second = applyLive(first, live(NOW + STEP_MS, 5), NOW + STEP_MS);
        expect(toSnapshot(second).forecast).toEqual([]);
    });

    it('forgets data older than 48 hours but keeps the value it started with', () => {
        let state = applyLive(EMPTY_STATE, live(NOW - 60 * HOUR, 10), NOW - 60 * HOUR);
        state = applyLive(state, live(NOW - 50 * HOUR, 20), NOW - 50 * HOUR);
        state = applyLive(state, live(NOW, 30), NOW);
        expect(state.readings[RIDE]).toEqual([
            [NOW - 50 * HOUR, 20],
            [NOW, 30],
        ]);
        expect(state.spans).toEqual([{ from: NOW, to: NOW }]);
    });
});

describe('applyHistory', () => {
    const outage = () =>
        watch(watch(EMPTY_STATE, NOW - 25 * HOUR, NOW - 6 * HOUR, 40), NOW - 3 * HOUR, NOW, 40);

    it('fills an outage', () => {
        const state = applyHistory(outage(), history(15, NOW - 20 * HOUR), NOW);
        expect(sampleAt(state, NOW - 4 * HOUR)).toBe(15);
    });

    it('never changes what the server saw itself', () => {
        const state = applyHistory(outage(), history(15, NOW - 20 * HOUR), NOW);
        expect(sampleAt(state, NOW - 10 * HOUR)).toBe(40);
        expect(sampleAt(state, NOW - 6 * HOUR)).toBe(40);
        expect(sampleAt(state, NOW - 3 * HOUR)).toBe(40);
        expect(series(state).at(-1)).toBe(40);
    });

    it.each([0, 40])('keeps live waits when filled %i minutes after a long outage', (minutes) => {
        const before = watch(EMPTY_STATE, NOW - 25 * HOUR, NOW - 3 * HOUR, 40);
        const now = NOW + minutes * MINUTE;
        const back = watch(before, NOW, now, 40);
        const filled = applyHistory(back, history(15, NOW - 2.5 * HOUR), now);
        expect(sampleAt(filled, NOW - 2 * HOUR)).toBe(15);
        expect(series(filled).slice(288 - minutes / 5)).toEqual(Array(minutes / 5 + 1).fill(40));
    });

    it('never changes a sample it already had, whatever the order of outages', () => {
        let seed = 7;
        const random = (below: number) => {
            seed = (seed * 48271) % 2147483647;
            return seed % below;
        };
        for (let round = 0; round < 30; round += 1) {
            let state = EMPTY_STATE;
            for (let at = NOW - 26 * HOUR; at <= NOW; at += STEP_MS) {
                if (random(20) === 0) at += random(50) * STEP_MS;
                state = applyLive(state, live(at, random(3) * 10), at);
                if (random(12) > 0) continue;
                const from = at - random(20) * HOUR;
                const readings = Array.from({ length: 30 }, (_, index) => ({
                    rideId: RIDE,
                    at: at - (30 - index) * HOUR,
                    value: 100 + random(3) * 10,
                }));
                const gaps = random(2) ? [{ from, to: from + 2 * HOUR }] : [];
                const known = series(state);
                state = applyHistory(state, { readings, shows: [], gaps }, at);
                const kept = series(state).filter((_, index) => known[index] !== NOT_OBSERVED);
                expect(kept).toEqual(known.filter((value) => value !== NOT_OBSERVED));
            }
        }
        // Thousands of steps, which a busy computer can take a while over.
    }, 20_000);

    it('does not trust the last hour, and fills it later', () => {
        const first = applyLive(EMPTY_STATE, live(NOW, 40), NOW);
        const filled = applyHistory(first, history(15, NOW - 30 * HOUR), NOW);
        expect(sampleAt(filled, NOW - HOUR)).toBe(15);
        expect(sampleAt(filled, NOW - 30 * MINUTE)).toBe(NOT_OBSERVED);
        const later = NOW + HOUR;
        const watched = watch(filled, NOW + STEP_MS, later, 40);
        expect(needsBackfill(watched, later)).toBe(true);
        const complete = applyHistory(watched, history(15, NOW - 30 * HOUR), later);
        expect(sampleAt(complete, NOW - 30 * MINUTE)).toBe(15);
        expect(sampleAt(complete, NOW)).toBe(40);
        expect(needsBackfill(complete, later + HOUR)).toBe(false);
    });

    it('leaves a gap in the history itself as no data', () => {
        const gaps = [{ from: NOW - 5 * HOUR, to: NOW - 4 * HOUR }];
        const state = applyHistory(outage(), history(15, NOW - 20 * HOUR, gaps), NOW);
        expect(sampleAt(state, NOW - 4.5 * HOUR)).toBe(NOT_OBSERVED);
        expect(sampleAt(state, NOW - 3.5 * HOUR)).toBe(15);
        expect(sampleAt(state, NOW - 5.5 * HOUR)).toBe(15);
    });

    it('gives a ride missing from the history no data, not its last wait', () => {
        const state = applyHistory(outage(), { readings: [], shows: [], gaps: [] }, NOW);
        expect(sampleAt(state, NOW - 4 * HOUR)).toBe(NOT_OBSERVED);
        expect(series(state).at(-1)).toBe(40);
    });

    it('adds past shows once', () => {
        const show = { name: 'Fantasmic!', park: 'dl', at: NOW - 12 * HOUR, kind: 'show' } as const;
        const past = { readings: [], shows: [show, { ...show, at: NOW + HOUR }], gaps: [] };
        const once = applyHistory(outage(), past, NOW);
        expect(applyHistory(once, past, NOW).shows).toEqual([show]);
    });
});

describe('needsBackfill', () => {
    it('waits 30 minutes between attempts', () => {
        const state = applyLive(EMPTY_STATE, live(NOW, 40), NOW);
        expect(needsBackfill(state, NOW)).toBe(true);
        const tried = { ...state, backfilledAt: NOW };
        expect(needsBackfill(tried, NOW + 29 * MINUTE)).toBe(false);
        expect(needsBackfill(tried, NOW + 30 * MINUTE)).toBe(true);
    });
});
