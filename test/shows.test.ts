import { describe, expect, it } from 'vitest';

import type { Show } from '../shared/contract';
import { lastsMs, PROGRAMMES } from '../page/scene/parade-route';
import { press } from '../page/controls';
import { isFollowing, isWatching, showLasts, watch } from '../page/shows';
import { freshState, type AppState } from '../page/store';
import { advance, choose, describeTime, pressTimeline, rangeOf } from '../page/timeline';
import { layPoints, spread } from '../page/timeline-points';
import { makeSnapshot, NOW } from './snapshot-fixture';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const listed = (name: string, at: number, kind: Show['kind'] = 'show'): Show => ({
    name,
    park: 'dca',
    at,
    kind,
});
const water = listed('World of Color', NOW - 17 * HOUR);
const parade = listed('A Christmas Fantasy Parade', NOW - 3 * HOUR, 'parade');
const tonight = listed('World of Color', NOW + 7 * HOUR);
const state = (over: Partial<AppState> = {}): AppState => ({
    ...freshState(NOW),
    snapshot: makeSnapshot({ shows: [water, parade, tonight] }),
    ...over,
});
const after = (before: AppState, change: Partial<AppState>): AppState => ({ ...before, ...change });

describe('how long a show lasts', () => {
    it('covers the whole of every parade that is drawn', () => {
        for (const programme of PROGRAMMES) {
            const lasts = showLasts(listed(programme.listed, 0, 'parade')) ?? 0;
            expect(lasts).toBeGreaterThanOrEqual(lastsMs(programme));
            expect(lasts - lastsMs(programme)).toBeLessThan(MINUTE);
        }
    });

    it('is unknown for a show that is not drawn', () => {
        expect(showLasts(listed('Fantasmic!', 0))).toBeUndefined();
        expect(showLasts(listed('Any name', 0, 'fireworks'))).toBeGreaterThan(0);
    });
});

describe('watching a show', () => {
    it('starts at its first minute, and flies there from wherever the visitor was', () => {
        const before = state({ ride: 'x', panel: 'ride', park: 'dl', menu: 'main', flights: 3 });
        expect(watch(before, water)).toMatchObject({
            watching: water,
            at: water.at,
            playing: 'show',
            ride: undefined,
            panel: undefined,
            park: undefined,
            menu: undefined,
            flights: 4,
        });
    });

    it('plays through to the end at a speed that can be followed, then stops', () => {
        let now = after(state(), watch(state(), water));
        let seconds = 0;
        while (now.playing && seconds < 600) {
            now = after(now, advance(now, 0.05));
            seconds += 0.05;
        }
        expect(now.at).toBe(water.at + (showLasts(water) ?? 0));
        expect(isWatching(now)).toBe(false);
        expect(seconds).toBeGreaterThan(60);
        expect(seconds).toBeLessThan(180);
    });

    it('plays a show that is still to come, past the last forecast', () => {
        const range = rangeOf(state().snapshot, NOW);
        expect(range.to).toBe(tonight.at + (showLasts(tonight) ?? 0));
        const now = after(state(), watch(state(), tonight));
        expect(advance(now, 0.1).at).toBeGreaterThan(tonight.at);
    });

    it('pauses and carries on where it was when pressed again', () => {
        const begun = after(state(), watch(state(), water));
        const later = after(begun, advance(begun, 5));
        const paused = after(later, watch(later, { ...water }));
        expect(paused).toMatchObject({ playing: undefined, at: later.at, watching: water });
        expect(after(paused, watch(paused, water))).toMatchObject({
            playing: 'show',
            at: later.at,
        });
        expect(after(paused, pressTimeline(paused, 'show'))).toMatchObject({
            playing: 'show',
            at: later.at,
        });
        expect(pressTimeline(later, 'show')).toEqual({ playing: undefined });
    });

    it('changes to another show at once', () => {
        const begun = after(state(), watch(state(), water));
        expect(watch(begun, parade)).toMatchObject({ watching: parade, at: parade.at });
    });

    it('is over once the time is moved away, or the day is played instead', () => {
        const begun = after(state(), watch(state(), water));
        const range = rangeOf(begun.snapshot, NOW);
        expect(isWatching(begun)).toBe(true);
        expect(isWatching(after(begun, choose(range, NOW - HOUR)))).toBe(false);
        expect(isWatching(after(begun, pressTimeline(begun, 'now')))).toBe(false);
        expect(isWatching(after(begun, pressTimeline(begun, 'day')))).toBe(false);
    });

    it('goes back to a show that is still playing after the visitor has flown away', () => {
        const begun = after(state(), watch(state(), water));
        expect(isFollowing(begun)).toBe(true);
        for (const away of [{ park: 'dl' }, { ride: 'x' }, { seated: false }] as const) {
            const gone = after(begun, away);
            expect(isFollowing(gone)).toBe(false);
            const back = after(gone, watch(gone, water));
            expect(isFollowing(back)).toBe(true);
            expect(back).toMatchObject({ playing: 'show', at: begun.at, flights: 2 });
        }
    });

    it('is forgotten once it ends or is left, so that coming back in time does not reopen it', () => {
        const begun = after(state(), watch(state(), water));
        const end = after(begun, { at: water.at + (showLasts(water) ?? 0) - 1 });
        expect(after(end, advance(end, 0.05)).watching).toBeUndefined();
        const range = rangeOf(begun.snapshot, NOW);
        const within = choose(range, water.at + 5 * MINUTE, begun.watching);
        expect(after(begun, within).watching).toBe(water);
        expect(after(begun, choose(range, NOW - HOUR, begun.watching)).watching).toBeUndefined();
        // Mickey's answers about a time are about the waits, not the show.
        expect(after(begun, choose(range, water.at + 5 * MINUTE)).watching).toBeUndefined();
        expect(after(begun, press(begun, 'intro')).watching).toBeUndefined();
    });

    it('stays within the timeline when it has already begun', () => {
        const on = listed('World of Color', NOW - 5 * MINUTE);
        expect(rangeOf(makeSnapshot({ shows: [on] }), NOW).to).toBe(on.at + (showLasts(on) ?? 0));
        const now = after(state(), { ...watch(state(), on), at: NOW + MINUTE });
        expect(describeTime(now).detail).toBe('World of Color, earlier today');
    });

    it('says which show it is', () => {
        const past = after(state(), watch(state(), water));
        expect(describeTime(past).detail).toBe('World of Color, yesterday');
        const next = after(state(), watch(state(), tonight));
        expect(describeTime(next).detail).toBe('World of Color, later today');
    });
});

describe('the points on the timeline', () => {
    const range = { from: NOW - 24 * HOUR, now: NOW, to: NOW + 10 * HOUR };
    const day = (start: number) => [
        ...[1, 2, 4, 5, 6].map((hour) => listed('¡Viva Navidad!', start + hour * HOUR, 'parade')),
        ...[1.5, 3.5].map((hour) =>
            listed('A Christmas Fantasy Parade', start + hour * HOUR, 'parade'),
        ),
        ...[7, 8.5].map((hour) => listed('World of Color', start + hour * HOUR)),
        listed('Fantasmic!', start + 7 * HOUR),
        listed('Holiday fireworks', start + 7.5 * HOUR, 'fireworks'),
    ];
    const shows = [...day(NOW - 23 * HOUR), ...day(NOW)];

    it('stand clear of one another inside the timeline', () => {
        for (const [width, gap] of [
            [1100, 26],
            [620, 26],
            [340, 32],
        ] as const) {
            const points = layPoints(shows, range, width, gap);
            const places = points.map(({ x }) => x);
            expect(Math.min(...places)).toBeGreaterThanOrEqual(gap / 2 - 0.01);
            expect(Math.max(...places)).toBeLessThanOrEqual(width - gap / 2 + 0.01);
            for (let i = 1; i < places.length; i++)
                expect((places[i] ?? 0) - (places[i - 1] ?? 0)).toBeGreaterThan(gap - 0.01);
        }
    });

    it('keep every different show of both days, even on a phone', () => {
        const points = layPoints(shows, range, 340, 32);
        const kept = (from: number, to: number) =>
            new Set(
                points.flatMap(({ show }) => (show.at > from && show.at < to ? show.name : [])),
            );
        const all = ['¡Viva Navidad!', 'A Christmas Fantasy Parade', 'World of Color'];
        for (const found of [kept(range.from, NOW - HOUR), kept(NOW, range.to)])
            expect(found).toEqual(new Set([...all, 'Holiday fireworks']));
    });

    it('keep every showing where there is room, but never one that is not drawn', () => {
        const names = layPoints(shows, range, 1600, 26).map(({ show }) => show.name);
        expect(names).toHaveLength(20);
        expect(names).not.toContain('Fantasmic!');
    });

    it('put the next showing first when there is not room for both', () => {
        const late = NOW + 8 * HOUR;
        const points = layPoints(shows, { ...range, now: late }, 300, 34);
        const water = points.filter(({ show }) => show.name === 'World of Color' && show.at > NOW);
        expect(water.map(({ show }) => show.at)).toContain(NOW + 8.5 * HOUR);
    });

    it('never move a repeat far from its time to fit it in', () => {
        const [width, gap] = [700, 26];
        const seen = new Set<string>();
        for (const { show, x } of layPoints(shows, range, width, gap)) {
            const place = ((show.at - range.from) / (range.to - range.from)) * width;
            const first = !seen.has(`${show.name} ${show.at > NOW}`);
            seen.add(`${show.name} ${show.at > NOW}`);
            if (!first) expect(Math.abs(x - place)).toBeLessThan(gap * 2);
        }
    });

    it('leave out the fireworks where nothing may move', () => {
        const calm = layPoints(shows, range, 1600, 26, true).map(({ show }) => show.kind);
        expect(calm).not.toContain('fireworks');
        expect(calm).toHaveLength(18);
    });

    it('are left where they belong when nothing is in the way', () => {
        expect(spread([50, 200, 300], 26, 400)).toEqual([50, 200, 300]);
        expect(spread([100, 100], 20, 400)).toEqual([90, 110]);
        expect(spread([395, 399], 20, 400)).toEqual([370, 390]);
    });
});
