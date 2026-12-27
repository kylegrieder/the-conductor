import { describe, expect, it } from 'vitest';

import { freshState, type AppState } from '../page/store';
import {
    advance,
    averages,
    choose,
    describeTime,
    fireworksAt,
    marksFor,
    pressTimeline,
    rangeOf,
} from '../page/timeline';
import { CLOSED } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const id = RIDES[0]?.id ?? '';
const points = [1, 2, 3].map((hours) => ({ at: NOW + hours * HOUR, wait: 30 * hours }));
const snapshot = makeSnapshot({
    rides: [{ id, series: flatSeries(40, 20) }],
    forecast: [{ id, points }],
});
const state = (over: Partial<AppState> = {}): AppState => ({
    ...freshState(NOW),
    snapshot,
    ...over,
});

describe('rangeOf', () => {
    it('runs from 24 hours ago to the last forecast of the day', () => {
        expect(rangeOf(snapshot, NOW)).toEqual({
            from: NOW - 24 * HOUR,
            now: NOW,
            to: NOW + 3 * HOUR,
        });
        expect(rangeOf({ ...snapshot, forecast: [] }, NOW).to).toBe(NOW);
    });
});

describe('choose', () => {
    it('holds a chosen time, stops playing, and snaps to now', () => {
        const range = rangeOf(snapshot, NOW);
        expect(choose(range, NOW - HOUR)).toEqual({ at: NOW - HOUR, playing: undefined });
        expect(choose(range, NOW - 2 * MINUTE)).toEqual({ at: undefined, playing: undefined });
        expect(choose(range, NOW + 9 * HOUR).at).toBe(NOW + 3 * HOUR);
        expect(choose(range, NOW - 90 * HOUR).at).toBe(NOW - 24 * HOUR);
    });
});

describe('playing', () => {
    const run = (start: AppState) => {
        let [now, seconds] = [start, 0];
        while (now.playing && seconds < 120) {
            now = { ...now, ...advance(now, 0.1) };
            seconds += 0.1;
        }
        return { ...now, seconds };
    };

    it('replays the day in about half a minute and ends live', () => {
        const start = { ...state(), ...pressTimeline(state(), 'day') };
        expect(start.at).toBe(NOW - 24 * HOUR);
        const end = run(start);
        expect(end.at).toBeUndefined();
        expect(end.seconds).toBeGreaterThan(20);
        expect(end.seconds).toBeLessThan(45);
    });

    it('carries on from a time already chosen, and pauses where it is', () => {
        const past = state({ at: NOW - 5 * HOUR });
        expect(pressTimeline(past, 'day')).toEqual({ playing: 'day', at: NOW - 5 * HOUR });
        expect(pressTimeline({ ...past, playing: 'day' }, 'day')).toEqual({ playing: undefined });
    });

    it('plays the rest of today from now, and stops on the last forecast', () => {
        const start = { ...state(), ...pressTimeline(state(), 'rest') };
        expect(start).toMatchObject({ playing: 'rest', at: NOW });
        expect(run(start).at).toBe(NOW + 3 * HOUR);
    });

    it('goes back to now', () => {
        expect(pressTimeline(state({ at: NOW - HOUR, playing: 'day' }), 'now')).toEqual({
            at: undefined,
            playing: undefined,
        });
    });
});

describe('averages', () => {
    it('keeps measured and forecast waits apart, and leaves gaps while closed', () => {
        const closed = { ...snapshot, rides: [{ id, series: flatSeries(40, CLOSED) }] };
        const { measured, forecast } = averages(closed);
        expect(measured.filter(({ wait }) => wait !== null)).toEqual([{ at: NOW, wait: 40 }]);
        expect(forecast.map(({ wait }) => wait)).toEqual([30, 60, 90]);
    });
});

describe('describeTime', () => {
    it('says plainly what is measured and what is forecast', () => {
        expect(describeTime(state())).toMatchObject({
            clock: '2:00 pm',
            detail: 'Now, average 40 min',
        });
        expect(describeTime(state({ at: NOW - 20 * HOUR }))).toMatchObject({
            clock: '6:00 pm',
            detail: 'Yesterday, average 20 min',
        });
        expect(describeTime(state({ at: NOW + HOUR })).detail).toBe('Forecast, average 30 min');
        expect(describeTime({ ...state(), snapshot: undefined }).detail).toBe('Now');
        expect(describeTime(state()).traffic).toContain('typical');
    });
});

describe('fireworksAt', () => {
    const shows = [
        { name: 'Holiday fireworks', park: 'dl', at: NOW - HOUR, kind: 'fireworks' },
        { name: 'Fantasmic!', park: 'dl', at: NOW - 3 * HOUR, kind: 'show' },
    ] as const;
    it('lasts for the length of the show, and only for fireworks', () => {
        const night = { ...snapshot, shows };
        expect(fireworksAt(night, NOW - HOUR + MINUTE)).toBe(true);
        expect(fireworksAt(night, NOW - HOUR - MINUTE)).toBe(false);
        expect(fireworksAt(night, NOW - 20 * MINUTE)).toBe(false);
        expect(fireworksAt(night, NOW - 3 * HOUR + MINUTE)).toBe(false);
    });
});

describe('day names', () => {
    const at = (time: string) => Date.parse(`2026-07-15T${time}:00-07:00`);
    const detail = (now: number, shown: number) =>
        describeTime({ ...freshState(now), at: shown }).detail;
    it('follow the calendar, even just after midnight', () => {
        expect(detail(at('15:00'), at('02:00'))).toBe('Earlier today');
        expect(detail(at('01:00'), at('01:00') - 2 * HOUR)).toBe('Yesterday');
    });
});

describe('scheduled shows', () => {
    it('marks past fireworks, and every show still to come', () => {
        const show = (name: string, hours: number, kind: 'fireworks' | 'show') =>
            ({ name, park: 'dl', at: NOW + hours * HOUR, kind }) as const;
        const shows = [
            show('Fantasmic!', -4, 'show'),
            show('Holiday fireworks', -3, 'fireworks'),
            show('Fantasmic!', 1, 'show'),
            show('Holiday fireworks', 2, 'fireworks'),
            show('Fantasmic!', 9, 'show'),
        ];
        expect(marksFor({ ...snapshot, shows }, rangeOf(snapshot, NOW))).toEqual([
            { at: NOW - 3 * HOUR, text: 'Fireworks' },
            { at: NOW + HOUR, text: 'Fantasmic!' },
            { at: NOW + 2 * HOUR, text: 'Fireworks' },
        ]);
    });

    it('marks World of Color once it has been, unlike the shows that are not drawn', () => {
        const at = NOW - 4 * HOUR;
        const listed = (name: string) => ({ name, park: 'dca', at, kind: 'show' }) as const;
        const shows = [listed('World of Color'), listed('Fantasmic!')];
        expect(marksFor({ ...snapshot, shows }, rangeOf(snapshot, NOW))).toEqual([
            { at, text: 'World of Color' },
        ]);
    });

    it('marks the parades that have been, because they can be watched again', () => {
        const at = NOW - 4 * HOUR;
        const shows = [
            { name: 'A Christmas Fantasy Parade', park: 'dl', at, kind: 'parade' },
        ] as const;
        expect(marksFor({ ...snapshot, shows }, rangeOf(snapshot, NOW))).toEqual([
            { at, text: 'A Christmas Fantasy Parade' },
        ]);
    });
});
