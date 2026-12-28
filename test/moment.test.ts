import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { momentFrom, pathTo, PLACES, placeOf, timeOf, titleOf } from '../page/moment';
import { freshState } from '../page/store';
import { WHOLE_RESORT } from '../page/scene/camera';
import config from '../firebase.json';

const NOON = Date.parse('2026-12-28T20:00:00Z');
const NIGHT = Date.parse('2026-12-29T05:10:00Z');
const HOUR = 3_600_000;
const CARS = { x: 2, y: 1, z: 40, distance: 32, turn: 0.2, tilt: 0.6 };
const opened = (path: string) => momentFrom(new URL(path, 'https://example.test').search);

describe('a shared moment', () => {
    it('opens where and when it was shared, and in the same colours', () => {
        const moment = { at: NIGHT, view: CARS, film: true };
        expect(opened(pathTo(moment))).toEqual(moment);
        const plain = { at: NOON, view: CARS, film: false };
        expect(opened(pathTo(plain))).toEqual(plain);
    });

    it('keeps the minute that its clock showed', () => {
        const late = { at: NOON + 48_000, view: CARS, film: false };
        expect(opened(pathTo(late))?.at).toBe(NOON);
    });

    it('turns the short way, however often the visitor has gone round', () => {
        const spun = { at: NOON, view: { ...CARS, turn: 0.2 + 6 * Math.PI }, film: false };
        expect(opened(pathTo(spun))?.view.turn).toBeCloseTo(0.2, 2);
    });

    it('is ignored when any of it is missing or impossible', () => {
        for (const search of [
            '',
            '?view=list',
            '?from=1_2_3',
            '?from=1_1_1_9999_0_1',
            '?from=a_1_1_30_0_1',
            '?from=1_1_1_30_0_1_7',
        ])
            expect(momentFrom(search)).toBeUndefined();
        const odd = momentFrom('?from=2_1_40_32_0.2_0.6&at=1e99');
        expect(odd).toEqual({ at: undefined, view: CARS, film: false });
    });
});

describe('the picture on a shared link', () => {
    it('is of the nearest land, by the light at the time', () => {
        expect(pathTo({ at: NIGHT, view: CARS, film: false })).toMatch(
            /^\/see\/cars-land-night\/\?/,
        );
        expect(pathTo({ at: NOON, view: CARS, film: false })).toMatch(/^\/see\/cars-land-day\/\?/);
    });

    it('is of the whole resort from far away', () => {
        expect(placeOf(WHOLE_RESORT).name).toBe('Disneyland Resort');
    });

    it('says what it shows', () => {
        expect(titleOf('Cars Land', 'night')).toBe('Cars Land at night');
        expect(titleOf('Cars Land', 'day')).toBe('Cars Land by day');
    });

    it('exists for every place it can name', () => {
        expect(new Set(PLACES.map(({ slug }) => slug)).size).toBe(PLACES.length);
        for (const { slug } of PLACES)
            for (const light of ['day', 'night']) {
                expect(slug).toMatch(/^[a-z0-9-]+$/);
                expect(existsSync(`page/public/share/${slug}-${light}.jpg`), slug).toBe(true);
            }
    });
});

describe('the time of a shared moment', () => {
    const state = { ...freshState(NOON), now: NOON };

    it('is shown while the timeline still reaches it', () => {
        expect(timeOf(state, NOON - 3 * HOUR)).toMatchObject({ at: NOON - 3 * HOUR });
    });

    it('is the present for a link opened straight away', () => {
        expect(timeOf(state, NOON - 60_000)).toMatchObject({ at: undefined });
    });

    it('is gone once a day has passed, or before it could have happened', () => {
        expect(timeOf(state, NOON - 25 * HOUR)).toBeUndefined();
        expect(timeOf(state, NOON + 40 * HOUR)).toBeUndefined();
    });
});

describe('the pages behind shared links', () => {
    it('are never kept by a browser, because each names the files of one release', () => {
        const rule = config.hosting.headers.find(({ source }) => source === '/see/**');
        expect(rule?.headers).toContainEqual({ key: 'Cache-Control', value: 'no-cache' });
    });

    it('start from tags that the build can fill in', () => {
        const page = readFileSync('page/index.html', 'utf8');
        for (const name of ['og:title', 'og:image', 'og:url']) expect(page).toContain(name);
    });
});
