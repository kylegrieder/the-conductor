import { Color, InstancedBufferGeometry, Mesh, type Object3D, type ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { dryLand } from '../page/scene/dry-land';
import { createUniforms } from '../page/scene/materials';
import { createPalARound, TURN_SPEED } from '../page/scene/pal-a-round';
import { createWorldOfColor, LASTS_SECONDS, showTime } from '../page/scene/world-of-color';
import { paceOf, type Now } from '../page/scene/night-show';
import {
    lookAt,
    momentOf,
    ORIGINAL,
    playing,
    SEASON_OF_LIGHT,
    type Pattern,
} from '../page/scene/world-of-color-scenes';
import { audience, buildShow } from '../page/scene/world-of-color-show';
import { layJets, PLATFORM, playAt, TALLEST } from '../page/scene/world-of-color-water';
import { RESORT } from './map-fixture';
import { insideAny } from './sweep';

const MINUTE = 60_000;
const NINE = Date.parse('2026-12-27T21:00:00-08:00');
const HALF_PAST_TEN = NINE + 90 * MINUTE;
const listed = (at: number): Show => ({ name: 'World of Color', park: 'dca', at, kind: 'show' });
const tonight = [listed(NINE), listed(HALF_PAST_TEN)];
const uniforms = createUniforms();
const jets = layJets();
const SHOWS = { 'Season of Light': SEASON_OF_LIGHT, 'the original': ORIGINAL };

describe('when World of Color is on', () => {
    it('follows the park’s own times', () => {
        expect(showTime(tonight, NINE - 60 * MINUTE)).toBeUndefined();
        expect(showTime(tonight, NINE - 10 * MINUTE)).toBe(-600);
        expect(showTime(tonight, NINE + 5 * MINUTE)).toBe(300);
        expect(showTime(tonight, NINE + LASTS_SECONDS * 1000)).toBeUndefined();
        expect(showTime(tonight, HALF_PAST_TEN + MINUTE)).toBe(60);
        expect(showTime([{ ...listed(NINE), name: 'Fantasmic!' }], NINE)).toBeUndefined();
    });
});

describe.each(Object.entries(SHOWS))('%s', (_, scenes) => {
    it('runs its scenes in order and is dark before they stop', () => {
        const starts = scenes.map(({ from }) => from);
        expect(starts).toEqual([...starts].sort((a, b) => a - b));
        expect(starts[0]).toBe(0);
        expect(momentOf(scenes, -1)).toBeUndefined();
        const end = momentOf(scenes, LASTS_SECONDS - 1);
        for (const jet of jets) expect(end && playAt(end, jet, LASTS_SECONDS).height).toBe(0);
    });

    it('never jumps, not even from one scene to the next', () => {
        const heights = (seconds: number) => {
            const moment = momentOf(scenes, seconds);
            return jets.map((jet) => (moment ? playAt(moment, jet, seconds).height : 0));
        };
        for (const { from } of scenes)
            for (let at = from - 1; at < from + 4; at += 0.05) {
                const [now, next] = [heights(at), heights(at + 0.05)];
                const jumps = now.map((height, i) => Math.abs((next[i] ?? 0) - height));
                expect(Math.max(...jumps)).toBeLessThan(1);
            }
    });
});

describe('the fountains', () => {
    it('all stand on the platform, which is all in the bay', () => {
        const [wet, on] = [
            insideAny(RESORT.water.map(({ outline }) => outline)),
            insideAny([PLATFORM]),
        ];
        expect(jets.length).toBeGreaterThan(250);
        expect(jets.filter(({ x, z }) => !wet(x, z) || !on(x, z))).toEqual([]);
    });

    it.each<Pattern>(['wall', 'wave', 'chase', 'middle', 'pulse', 'sides'])(
        'keep within their reach in a %s',
        (pattern) => {
            for (let along = -1; along <= 1; along += 0.1)
                for (let at = 0; at < 20; at += 0.3) {
                    expect(playing(pattern, along, at)).toBeGreaterThanOrEqual(0);
                    expect(playing(pattern, along, at)).toBeLessThanOrEqual(1.001);
                }
        },
    );

    it('reach higher than the wheel at the finale', () => {
        const at = 1270;
        const moment = momentOf(SEASON_OF_LIGHT, at);
        const heights = jets.map((jet) => (moment ? playAt(moment, jet, at).height : 0));
        expect(
            Math.max(...jets.map(({ kind }, i) => (kind === 'geyser' ? (heights[i] ?? 0) : 0))),
        ).toBeGreaterThan(5.4);
        expect(Math.max(...heights)).toBeLessThanOrEqual(TALLEST.laser);
    });
});

describe('the show as it is drawn', () => {
    it('is light enough for a small screen', () => {
        const { object } = buildShow(RESORT, uniforms);
        let [triangles, draws] = [0, 0];
        object.traverse((part) => {
            if (part.type !== 'Mesh' && part.type !== 'Points') return;
            draws++;
            if (!(part instanceof Mesh)) return;
            const { geometry } = part;
            const copies = geometry instanceof InstancedBufferGeometry ? geometry.instanceCount : 1;
            triangles += ((geometry.index?.count ?? 0) / 3) * copies;
        });
        expect(draws).toBeLessThan(6);
        expect(triangles).toBeLessThan(12_000);
    });

    it('has an audience on the paving around the bay', () => {
        const guests = audience(RESORT);
        const dry = dryLand(RESORT);
        expect(guests.length).toBeGreaterThan(500);
        expect(guests.filter(({ x, z }) => !dry(x, z))).toEqual([]);
    });

    const { object, move } = buildShow(RESORT, uniforms);
    const named = (name: string) => object.getObjectByName(name) as Mesh<never, ShaderMaterial>;
    // Everything the shaders are given, as plain numbers.
    const drawn = (seconds: number, over: Partial<Now> = {}) => {
        move({
            seconds,
            gathered: 1,
            holidays: true,
            pace: 'live',
            quick: false,
            time: seconds,
            ships: true,
            ...over,
        });
        const flat = (value: unknown): number[] => {
            if (typeof value === 'number') return [value];
            if (value instanceof Color) return value.toArray();
            return Array.isArray(value) ? value.flatMap(flat) : [];
        };
        const own = ['mist', 'shine', 'wheel lights'].flatMap((name) =>
            Object.entries(named(name).material.uniforms)
                .filter(([key]) => key !== 'pointSize')
                .map(([key, { value }]) => [`${name} ${key}`, flat(value)] as const),
        );
        const { geometry } = object.getObjectByName('fountains') as Mesh;
        return new Map<string, readonly number[]>([
            ...own,
            ['fountains play', Array.from(geometry.getAttribute('play').array)],
            ['fountains tint', Array.from(geometry.getAttribute('tint').array)],
        ]);
    };

    it('stands wholly still within a scene for those who ask for less motion', () => {
        const still = { pace: 'still' } as const;
        expect(drawn(100, still)).toEqual(drawn(130, still));
        expect(drawn(100, still)).not.toEqual(drawn(300, still));
        expect(drawn(100)).not.toEqual(drawn(130));
    });

    it('dances no faster when the show is played through quickly', () => {
        const [slow, quick] = [drawn(400, { time: 10 }), drawn(412, { time: 10, quick: true })];
        for (const name of ['mist seconds', 'wheel lights seconds', 'fountains play'])
            expect(quick.get(name), name).toEqual(slow.get(name));
    });

    it('shows each scene in full where nothing may move, even when played quickly', () => {
        for (const holidays of [true, false])
            for (const { from } of holidays ? SEASON_OF_LIGHT : ORIGINAL)
                for (const pace of ['still', 'held'] as const)
                    expect(drawn(from + 1, { holidays, pace, quick: true })).toEqual(
                        drawn(from + 1, { holidays, pace }),
                    );
    });

    it('still melts from one scene to the next when played quickly', () => {
        // A frame at twelve times the real speed, on a slow device.
        const step = 0.4;
        const quick = { quick: true, time: 0 } as const;
        for (const holidays of [true, false])
            for (let at = step; at < 24 * 60; at += step) {
                const [now, next] = [at, at + step].map((s) =>
                    drawn(s, { ...quick, holidays }).get('shine colour'),
                );
                const jumps = (next ?? []).map((value, i) => Math.abs(value - (now?.[i] ?? 0)));
                expect(Math.max(...jumps), `at ${at}`).toBeLessThan(0.05);
            }
    }, 20_000);

    it('holds a single picture from beginning to end while the day flies past', () => {
        for (const holidays of [true, false]) {
            const held = { pace: 'held', holidays } as const;
            const first = drawn(1, held);
            for (let at = 20; at < LASTS_SECONDS; at += 45) expect(drawn(at, held)).toEqual(first);
        }
        expect(paceOf(false, true)).toBe('held');
        expect(paceOf(true, true)).toBe('held');
        expect(paceOf(true, false)).toBe('still');
        expect(paceOf(false, false)).toBe('live');
    });

    it.each([true, false])('changes nothing at a stroke (holidays: %s)', (holidays) => {
        const kept = ['mist seconds', 'mist picture', 'wheel lights seconds', 'fountains play'];
        const step = 0.02;
        for (const { from } of holidays ? SEASON_OF_LIGHT : ORIGINAL) {
            const [before, after] = [
                drawn(Math.max(from - step, 0), { holidays }),
                drawn(from + step, { holidays }),
            ];
            for (const [name, values] of after) {
                if (kept.includes(name) || name === 'fountains tint') continue;
                const jumps = values.map((value, i) =>
                    Math.abs(value - (before.get(name)?.[i] ?? 0)),
                );
                expect(Math.max(...jumps), `${name} at ${from}`).toBeLessThan(0.05);
            }
        }
    });

    it('swaps one mist picture for the next only while neither shows', () => {
        for (const scenes of [SEASON_OF_LIGHT, ORIGINAL])
            for (let at = 0.05; at < LASTS_SECONDS; at += 0.05) {
                const [then, now] = [momentOf(scenes, at - 0.05), momentOf(scenes, at)].map(
                    (moment) => moment && lookAt(moment),
                );
                if (!then || !now || then.picture === now.picture) continue;
                expect(Math.max(then.mist, now.mist)).toBeLessThan(0.1);
            }
    });

    it('blends the fountains’ colours from scene to scene', () => {
        const tints = (seconds: number) => drawn(seconds).get('fountains tint') ?? [];
        const [before, after, settled] = [tints(74.99), tints(75.01), tints(79)];
        const apart = (a: readonly number[], b: readonly number[]) =>
            a.reduce((sum, value, i) => sum + Math.abs(value - (b[i] ?? 0)), 0) / a.length;
        expect(apart(before, after)).toBeLessThan(apart(before, settled) / 5);
    });

    it('plays the holiday scenes in season and the original ones otherwise', () => {
        const mostly = (holidays: boolean) => drawn(40, { holidays }).get('wheel lights colours');
        const wanted = (scenes: typeof ORIGINAL) =>
            scenes[0]?.colours.flatMap((colour) => new Color(colour).toArray());
        expect(mostly(true)).toEqual(wanted(SEASON_OF_LIGHT));
        expect(mostly(false)).toEqual(wanted(ORIGINAL));
    });

    it('brings on its lasers, and fire in the original show alone', () => {
        const tallest = (kind: string, scenes: typeof ORIGINAL) => {
            const heights = Array.from({ length: LASTS_SECONDS / 2 }, (_, i) => {
                const moment = momentOf(scenes, i * 2);
                const found = jets.filter((jet) => jet.kind === kind);
                return Math.max(
                    ...found.map((jet) => (moment ? playAt(moment, jet, i * 2).height : 0)),
                );
            });
            return Math.max(...heights);
        };
        expect(tallest('laser', SEASON_OF_LIGHT)).toBeGreaterThan(5);
        expect(tallest('laser', ORIGINAL)).toBeGreaterThan(5);
        expect(tallest('flame', ORIGINAL)).toBeGreaterThan(1);
        expect(tallest('flame', SEASON_OF_LIGHT)).toBe(0);
    });

    it('lights its mist screens, and is dark all over once it ends', () => {
        expect(drawn(160).get('mist strength')).toEqual([1]);
        expect(drawn(1300).get('mist strength')).toEqual([0]);
        expect(Math.max(...(drawn(1300).get('shine colour') ?? [1]))).toBeLessThan(0.05);
    });

    it('keeps the wheel’s lights on its turning spokes', () => {
        const wheel = createPalARound(uniforms);
        wheel.move(10);
        drawn(100);
        expect(named('wheel lights').rotation.z).toBeCloseTo(10 * TURN_SPEED);
    });

    it('keeps them on its spokes while the wheel is stopped', () => {
        const wheel = createPalARound(uniforms);
        wheel.move(10);
        wheel.move(0);
        uniforms.moving.value = 500;
        drawn(100, { time: 500 });
        uniforms.moving.value = 0;
        expect(named('wheel lights').rotation.z).toBeCloseTo(0);
    });

    it('fills its terraces beforehand and empties them bit by bit afterwards', () => {
        const watching = (seconds: number, gathered: number) => {
            drawn(seconds, { gathered });
            const [from = 0, to = 0] = named('watchers').material.uniforms.watched
                ?.value as number[];
            const orders = [0.05, 0.25, 0.45, 0.65, 0.85];
            return orders.filter((order) => order > from + 0.25 && order < to + 0.25).length;
        };
        expect(watching(-1700, 0.05)).toBe(0);
        const half = watching(-900, 0.5);
        expect(half).toBeGreaterThan(0);
        expect(half).toBeLessThan(5);
        expect(watching(0, 1)).toBe(5);
        const leaving = watching(1400, 1);
        expect(leaving).toBeGreaterThan(0);
        expect(leaving).toBeLessThan(5);
        expect(watching(LASTS_SECONDS, 1)).toBe(0);
    });

    it('hides its parts together, so that the x-ray can put each one back', () => {
        drawn(-60);
        for (const name of ['fountains', 'mist', 'shine', 'wheel lights'])
            expect(named(name).visible).toBe(true);
    });
});

describe('fetching the show', () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    const playing = (object: Object3D) => object.getObjectByName('fountains')?.parent?.visible;

    it('waits until guests gather, then plays from the first minute', async () => {
        const load = vi.fn(async () => buildShow);
        const { object, move } = createWorldOfColor(RESORT, uniforms, undefined, load);
        move(tonight, NINE - 40 * MINUTE, true, 'live');
        expect(load).not.toHaveBeenCalled();
        move(tonight, NINE - 10 * MINUTE, true, 'live');
        await settle();
        move(tonight, NINE - 10 * MINUTE, true, 'live');
        expect(load).toHaveBeenCalledOnce();
        expect(object.visible).toBe(true);
        expect(playing(object)).toBe(false);
        move(tonight, NINE + MINUTE, true, 'live');
        expect(playing(object)).toBe(true);
        move(tonight, NINE + 30 * MINUTE, true, 'live');
        expect(object.visible).toBe(false);
    });

    it('holds one picture while somebody drags the time along, then plays on', async () => {
        const now = vi.spyOn(performance, 'now').mockReturnValue(100_000);
        const { object, move } = createWorldOfColor(
            RESORT,
            uniforms,
            undefined,
            async () => buildShow,
        );
        const mist = (minutes: number) => {
            move(tonight, NINE + minutes * MINUTE, true, 'live');
            const drawn = object.getObjectByName('wheel lights') as Mesh<never, ShaderMaterial>;
            return drawn?.material.uniforms.seconds?.value as number;
        };
        mist(1);
        await settle();
        const dragged = [3, 6, 9, 12, 15].map(mist);
        expect(new Set(dragged).size).toBe(1);
        now.mockReturnValue(101_000);
        uniforms.time.value = 50;
        expect(mist(15)).toBeCloseTo(50);
        uniforms.time.value = 0;
        now.mockRestore();
    });

    it('leaves the picture for dragging on a page that keeps still and seldom draws', async () => {
        const now = vi.spyOn(performance, 'now').mockReturnValue(100_000);
        const redraw = vi.fn();
        const { object, move } = createWorldOfColor(
            RESORT,
            uniforms,
            redraw,
            async () => buildShow,
        );
        const colours = (minutes: number) => {
            move(tonight, NINE + minutes * MINUTE, true, 'still');
            const drawn = object.getObjectByName('wheel lights') as Mesh<never, ShaderMaterial>;
            return JSON.stringify(drawn?.material.uniforms);
        };
        colours(1);
        await settle();
        redraw.mockClear();
        const held = colours(15);
        expect(redraw).toHaveBeenCalled();
        now.mockReturnValue(130_000);
        const settled = colours(15);
        expect(settled).not.toBe(held);
        now.mockReturnValue(160_000);
        expect(colours(15)).toBe(settled);
        now.mockRestore();
    });

    it('starts at once when a show is chosen, however far the time has jumped', async () => {
        const now = vi.spyOn(performance, 'now').mockReturnValue(100_000);
        const { object, move } = createWorldOfColor(
            RESORT,
            uniforms,
            undefined,
            async () => buildShow,
        );
        const [first, second] = tonight;
        move(tonight, NINE + 20 * MINUTE, true, 'live');
        await settle();
        uniforms.time.value = 50;
        const seconds = () => {
            const drawn = object.getObjectByName('wheel lights') as Mesh<never, ShaderMaterial>;
            return drawn.material.uniforms.seconds?.value as number;
        };
        move(tonight, NINE, true, 'live', first);
        expect(seconds()).toBe(50);
        move(tonight, HALF_PAST_TEN, true, 'live', second);
        expect(seconds()).toBe(50);
        move(tonight, HALF_PAST_TEN + 5 * MINUTE, true, 'live', second);
        expect(seconds()).not.toBe(50);
        uniforms.time.value = 0;
        now.mockRestore();
    });

    it('moves on through its scenes on a page that only wakes now and then', async () => {
        const now = vi.spyOn(performance, 'now').mockReturnValue(100_000);
        const { object, move } = createWorldOfColor(
            RESORT,
            uniforms,
            undefined,
            async () => buildShow,
        );
        const wake = (minutes: number) => {
            now.mockReturnValue(100_000 + minutes * MINUTE);
            move(tonight, NINE + minutes * MINUTE, true, 'still');
            const drawn = object.getObjectByName('wheel lights') as Mesh<never, ShaderMaterial>;
            return drawn?.material.uniforms.seconds?.value as number;
        };
        wake(1);
        await settle();
        const seen = Array.from({ length: 20 }, (_, i) => wake(1.5 + i / 2));
        expect(new Set(seen).size).toBeGreaterThan(4);
        now.mockRestore();
    });

    it('gathers its audience over the half hour before', () => {
        expect(showTime(tonight, NINE - 29 * MINUTE)).toBe(-29 * 60);
        expect(showTime(tonight, NINE - 31 * MINUTE)).toBeUndefined();
    });
});
