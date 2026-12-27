import { InstancedBufferGeometry, Mesh, type Object3D } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { dryLand } from '../page/scene/dry-land';
import { createUniforms } from '../page/scene/materials';
import { createWorldOfColor, LASTS_SECONDS, showTime } from '../page/scene/world-of-color';
import {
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

    it('stands still within a scene for those who ask for less motion', () => {
        const { object, move } = buildShow(RESORT, uniforms);
        const plays = (seconds: number) => {
            move({ seconds, gathered: 1, holidays: true, still: true });
            const water = object.getObjectByName('fountains') as Mesh;
            return Array.from(water.geometry.getAttribute('play').array);
        };
        expect(plays(100)).toEqual(plays(130));
        expect(plays(100)).not.toEqual(plays(300));
    });
});

describe('fetching the show', () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    const playing = (object: Object3D) => object.getObjectByName('fountains')?.parent?.visible;

    it('waits until guests gather, then plays from the first minute', async () => {
        const load = vi.fn(async () => buildShow);
        const { object, move } = createWorldOfColor(RESORT, uniforms, undefined, load);
        move(tonight, NINE - 40 * MINUTE, true, false);
        expect(load).not.toHaveBeenCalled();
        move(tonight, NINE - 10 * MINUTE, true, false);
        await settle();
        move(tonight, NINE - 10 * MINUTE, true, false);
        expect(load).toHaveBeenCalledOnce();
        expect(object.visible).toBe(true);
        expect(playing(object)).toBe(false);
        move(tonight, NINE + MINUTE, true, false);
        expect(playing(object)).toBe(true);
        move(tonight, NINE + 30 * MINUTE, true, false);
        expect(object.visible).toBe(false);
    });
});
