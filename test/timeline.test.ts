import { describe, expect, it } from 'vitest';

import { freshState, type AppState } from '../page/store';
import {
    advance,
    averages,
    choose,
    describeTime,
    drift,
    fireworksAt,
    pressSpeed,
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

    it('replays the whole day in about half a minute and ends live', () => {
        const start = { ...state(), ...pressSpeed(state({ choosing: 'day' }), 'day') };
        expect(start.at).toBe(NOW - 24 * HOUR);
        const end = run(start);
        expect(end.at).toBeUndefined();
        expect(end.seconds).toBeGreaterThan(20);
        expect(end.seconds).toBeLessThan(45);
    });

    it('carries on from a time already chosen, and pauses where it is', () => {
        const past = state({ at: NOW - 5 * HOUR });
        expect(pressSpeed({ ...past, choosing: 'day' }, 60)).toMatchObject({
            playing: 'day',
            replay: 60,
            at: NOW - 5 * HOUR,
        });
        const paused = pressTimeline({ ...past, playing: 'day' }, 'day');
        expect({ ...past, playing: 'day', ...paused }).toMatchObject({
            playing: undefined,
            at: NOW - 5 * HOUR,
            menu: undefined,
        });
    });

    it('asks for a speed before it plays anything', () => {
        const open = state({ menu: 'replay' });
        const asked = { ...open, ...pressTimeline(open, 'day') };
        expect(asked).toMatchObject({ choosing: 'day', menu: 'replay', playing: undefined });
        expect({ ...asked, ...pressTimeline(asked, 'rest') }).toMatchObject({ choosing: 'rest' });
        expect({ ...asked, ...pressTimeline(asked, 'day') }.choosing).toBeUndefined();
        const playing = { ...asked, ...pressSpeed(asked, 12) };
        expect(playing).toMatchObject({ playing: 'day', replay: 12, menu: undefined });
        expect(playing.choosing).toBeUndefined();
    });

    it('changes the speed of what is playing without starting over', () => {
        const playing = state({ menu: 'replay', playing: 'rest', at: NOW + HOUR });
        expect({ ...playing, ...pressSpeed(playing, 'day') }).toMatchObject({
            playing: 'rest',
            replay: 'day',
            at: NOW + HOUR,
            menu: undefined,
        });
        expect(pressSpeed(state(), 60)).toEqual({});
    });

    it('plays the rest of today from now, and stops on the last forecast', () => {
        const start = { ...state(), ...pressSpeed(state({ choosing: 'rest' }), 'day') };
        expect(start).toMatchObject({ playing: 'rest', at: NOW });
        expect(run(start).at).toBe(NOW + 3 * HOUR);
    });

    it.each([12, 60] as const)('plays at %i times the pace of life', (replay) => {
        const playing = state({ replay, playing: 'day', at: NOW - 5 * HOUR });
        expect(advance(playing, 2)).toEqual({ at: NOW - 5 * HOUR + 2000 * replay });
    });

    it('passes over the hours when the parks are closed, unless the whole day flies by', () => {
        const step = 5 * MINUTE;
        // Open for the first eight hours and the last eight.
        const series = flatSeries(20).map((wait, i) => (i > 96 && i < 192 ? CLOSED : wait));
        const night = { ...snapshot, rides: [{ id, series }] };
        const at = NOW - 24 * HOUR + 97 * step;
        const playing = state({ snapshot: night, playing: 'day', at: at + HOUR });
        expect(advance(playing, 0.1).at).toBe(NOW - 24 * HOUR + 192 * step);
        expect(advance({ ...playing, at: at + 10 * MINUTE }, 0.1).at).toBe(at + 10 * MINUTE + 1200);
        expect(advance({ ...playing, replay: 'day' }, 0.1).at).toBeLessThan(at + 2 * HOUR);
    });

    it('goes back to now', () => {
        expect(pressTimeline(state({ at: NOW - HOUR, playing: 'day' }), 'now')).toEqual({
            at: undefined,
            playing: undefined,
        });
    });
});

describe('a moment that was chosen', () => {
    it('goes on from there as time does, up to the end of the day', () => {
        expect(drift(state({ at: NOW - HOUR }), 1.5)).toEqual({ at: NOW - HOUR + 1500 });
        expect(drift(state({ at: NOW + 3 * HOUR }), 1)).toEqual({ at: NOW + 3 * HOUR });
    });

    it('leaves the present, a replay and a paused show alone', () => {
        const show = { park: 'dl', kind: 'parade', name: 'A parade', at: NOW - HOUR } as const;
        expect(drift(state(), 1)).toEqual({});
        expect(drift(state({ at: NOW - HOUR, playing: 'day' }), 1)).toEqual({});
        expect(drift(state({ at: NOW - HOUR, watching: show }), 1)).toEqual({});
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
