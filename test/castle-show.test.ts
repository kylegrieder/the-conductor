import { Group, InstancedMesh, Mesh, type Object3D } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { exampleShows, swapShows } from '../page/dev/example-shows';
import type { DevSettings } from '../page/dev/settings';
import { createCastleLights } from '../page/scene/castle-lights';
import { CASTLE_SCENES, castleLook } from '../page/scene/castle-scenes';
import {
    burstsAt,
    castleNight,
    createCastleShow,
    type CastleStyle,
} from '../page/scene/castle-show';
import { createUniforms } from '../page/scene/materials';
import { showLasts } from '../page/shows';
import { fireworksAt } from '../page/timeline';
import { createStore, freshState } from '../page/store';
import { toShows } from '../functions/src/feed/shows';
import { makeSnapshot } from './snapshot-fixture';

const AT = Date.parse('2027-10-02T21:30:00-07:00');
const MINUTE = 60_000;
const screams: Show = { name: 'Halloween Screams', park: 'dl', at: AT, kind: 'fireworks' };
const STYLES = Object.keys(CASTLE_SCENES) as CastleStyle[];

describe('the shows that the park lists', () => {
    const nameOf = (name: string) => toShows([{ name, starts: [AT] }], 'dl')[0];

    it('are known by the names they are listed under', () => {
        expect(nameOf('"Magic Happens" Parade')).toMatchObject({ name: 'Magic Happens' });
        expect(nameOf("Mulan's Lunar New Year Procession")).toMatchObject({ kind: 'parade' });
        expect(nameOf('Halloween Screams')).toMatchObject(screams);
        expect(nameOf('“Remember... Dreams Come True” Fireworks')?.kind).toBe('fireworks');
    });

    it('have no fireworks on a night of projections alone', () => {
        expect(nameOf('“Believe...In Holiday Magic” with Projections')).toMatchObject({
            name: 'Holiday projections',
            kind: 'show',
        });
        const dark = nameOf('Halloween Screams with Projections');
        expect(dark).toMatchObject({ name: 'Halloween Screams', kind: 'show' });
        const shows = dark ? [dark] : [];
        expect(fireworksAt(makeSnapshot({ shows }), AT + MINUTE)).toBe(false);
        expect(castleNight(shows, AT + MINUTE)?.style).toBe('screams');
    });
});

describe('the show on the castle', () => {
    it('runs for as long as its own show does', () => {
        const lasts = showLasts(screams) ?? 0;
        expect(castleNight([screams], AT - 1)).toBeUndefined();
        expect(castleNight([screams], AT + lasts - 1)?.seconds).toBeCloseTo(lasts / 1000, 1);
        expect(castleNight([screams], AT + lasts)).toBeUndefined();
        expect(fireworksAt(makeSnapshot({ shows: [screams] }), AT + lasts)).toBe(false);
    });

    it('is not mistaken for some other show', () => {
        expect(castleNight([{ ...screams, name: 'constructor' }], AT + 1)).toBeUndefined();
    });

    it('opens Halloween Screams with projections before any fireworks', () => {
        const night = makeSnapshot({ shows: [screams] });
        expect(burstsAt(night, AT + MINUTE)).toBe(false);
        expect(burstsAt(night, AT + 3 * MINUTE)).toBe(true);
    });

    it.each(STYLES)('fades up, changes gently and fades away: %s', (style) => {
        const lasts = 960;
        const look = (seconds: number) => castleLook({ style, seconds, lasts });
        expect(look(0).strength).toBe(0);
        expect(look(lasts).strength).toBe(0);
        const scenes = CASTLE_SCENES[style];
        expect(scenes.map(({ from }) => from)).toEqual(
            scenes.map(({ from }) => from).toSorted((a, b) => a - b),
        );
        for (const { from } of scenes.slice(1)) {
            expect(look(from).change).toBe(0);
            expect(look(from + 10).change).toBe(1);
        }
    });

    it('costs little to draw, and holds one picture when time is hurried past', () => {
        const { object, move } = createCastleLights(createUniforms());
        move({ style: 'screams', seconds: 300, lasts: 600 }, 'live', 5);
        let draws = 0;
        object.traverse((part: Object3D) => {
            if (part instanceof Mesh || part instanceof InstancedMesh) draws++;
        });
        expect(draws).toBeLessThan(12);
        const ball = object.getObjectByName('ball') as Mesh;
        const held = [100, 200, 300, 500].map((seconds) => {
            move({ style: 'screams', seconds, lasts: 600 }, 'held', seconds);
            return JSON.stringify((ball.material as { uniforms?: unknown }).uniforms);
        });
        expect(new Set(held).size).toBe(1);
    });

    it('is only fetched once a show begins', async () => {
        const load = vi.fn(async () => () => ({ object: new Group(), move: vi.fn() }));
        const show = createCastleShow(createUniforms(), undefined, load);
        show.move(undefined, 'live');
        expect(load).not.toHaveBeenCalled();
        show.move(castleNight([screams], AT + MINUTE), 'live');
        expect(load).toHaveBeenCalledOnce();
        await Promise.resolve();
        await Promise.resolve();
        show.move(castleNight([screams], AT + MINUTE), 'live');
        expect(show.object.children).toHaveLength(1);
        show.move(undefined, 'live');
        expect(show.object.visible).toBe(false);
        show.stop();
    });
});

describe('dragging the time across a show on the castle', () => {
    const drag = (moments: readonly number[], everyMs: number) => {
        vi.useFakeTimers();
        const seen: { strength: number; pace: string }[] = [];
        const lights = {
            object: new Group(),
            move: (_: unknown, pace: string, __: number, lit = 1) =>
                void seen.push({ strength: lit, pace }),
        };
        const redraw = vi.fn();
        const show = createCastleShow(createUniforms(), redraw, async () => () => lights);
        return {
            seen,
            redraw,
            show,
            async run() {
                show.move(castleNight([screams], AT + MINUTE), 'live');
                await vi.advanceTimersByTimeAsync(1);
                show.move(undefined, 'live');
                for (const moment of moments) {
                    await vi.advanceTimersByTimeAsync(everyMs);
                    show.move(castleNight([screams], moment), 'live');
                }
                show.stop();
                vi.useRealTimers();
                return seen;
            },
        };
    };

    it('never lights it brightly while it is dragged in and out of the show', async () => {
        const moments = Array.from({ length: 40 }, (_, i) => AT + (i % 2 ? -1 : 5) * MINUTE);
        const seen = await drag(moments, 80).run();
        expect(seen.length).toBeGreaterThan(10);
        expect(Math.max(...seen.map(({ strength }) => strength))).toBeLessThan(0.2);
    });

    it('holds one picture while it is dragged about within the show', async () => {
        const moments = Array.from({ length: 40 }, (_, i) => AT + (2 + (i % 2) * 5) * MINUTE);
        const seen = await drag(moments, 80).run();
        expect(new Set(seen.slice(3).map(({ pace }) => pace))).toEqual(new Set(['held']));
    });

    it('comes up fully once time is left alone, even on a page that keeps still', async () => {
        const moments = Array.from({ length: 40 }, (_, i) => AT + 5 * MINUTE + i * 50);
        const { redraw, run } = drag(moments, 50);
        const seen = await run();
        expect(redraw).toHaveBeenCalled();
        expect(seen.at(-1)).toEqual({ strength: 1, pace: 'live' });
    });
});

describe('the dev tools’ example shows', () => {
    it('are all shows that the page can draw, at Anaheim’s own hours', () => {
        for (const season of ['winter', 'halloween', 'none'] as const) {
            const shows = exampleShows(season, AT);
            expect(shows.every((show) => showLasts(show) !== undefined)).toBe(true);
        }
        expect(exampleShows('halloween', AT)).toContainEqual(screams);
    });

    it('give way to the real list again, even after new data has arrived', () => {
        const store = createStore({ ...freshState(AT), snapshot: makeSnapshot({ shows: [] }) });
        const settings: DevSettings = { season: 'halloween' };
        const swap = swapShows(store, settings);
        const names = () => new Set(store.get().snapshot?.shows.map(({ name }) => name));
        swap();
        expect(names()).toContain('Halloween Screams');
        settings.season = 'none';
        swap();
        expect(names()).toContain('Magic Happens');
        const fresh = makeSnapshot({ shows: [screams] });
        store.set({ snapshot: fresh });
        swap();
        expect(names()).toContain('Magic Happens');
        settings.season = undefined;
        swap();
        expect(store.get().snapshot).toBe(fresh);
    });
});
