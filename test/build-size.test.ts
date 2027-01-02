import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import type { Change } from '../page/change-log';
import { YEARS, yearsIn } from '../tools/time-machine';

const ASSETS = 'dist/assets';
const LIMIT = 672_000;
// What only some visits fetch, by the day or the hour that the park shows.
const OCCASIONAL =
    /^(winter|christmas|navidad|small-world|halloween|lunar-new-year|mansion|frightful|magic-happens|mulan|kit|surfaces|street-fleet|parade|castle-lights|wash|audience|watchers|fantasmic-show|world-of-color|rainfall|firework-bursts)[-.]/;
// The parts of those that belong to one season, of which a visitor only ever sees one.
const SEASONS = [
    /^(winter|christmas|navidad|small-world)[-.]/,
    /^(halloween|mansion|frightful)[-.]/,
    /^(magic-happens|mulan|lunar-new-year)[-.]/,
];
const OCCASIONAL_LIMIT = 45_000;
// What is fetched once a visitor opens or boards a ride, opens the calendar, the record book or the site engineering specs, asks Mickey for a fact or an answer, or turns on the sound.
const OPENED =
    /^(ride-facts|ride-panel|mickey-bubble|guide-panel|crowd-panel|crowd-days|record-panel|change-log-panel|ride-path|hood-rows|songs|hearing)[-.]/;
// Each recording is fetched only once something that makes it is near.
const RECORDING_LIMIT = 130_000;
const OPENED_LIMIT = 40_000;
// The tiny park that other pages embed, which the park itself never fetches.
const MINI = /^mini[-.]/;
const MINI_LIMIT = 30_000;
// Room for the lands as they are redrawn one by one from aerial photographs.
const LANDS_LIMIT = 10_000;
// What only an earlier year fetches, on top of the code that it shares with today's.
const THEN = /^(1955|2001|era-\d+|last-day|old-scene|street-fleet)[-.]/;
const YEAR_LIMITS = { 1955: 60_000, 2001: 30_000 } as const;
const BUILT = yearsIn(process.env, process.env.CHECK_BUILD ?? '');
const HIDDEN = YEARS.filter((year) => !BUILT.includes(year));

// Needs a fresh build, which the ordinary test run does not make.
describe.skipIf(!process.env.CHECK_BUILD)('the built page', () => {
    const files = existsSync(ASSETS) ? readdirSync(ASSETS) : [];
    const code = files.filter((file) => /\.(js|css|json)$/.test(file));
    const read = (file: string) => readFileSync(`${ASSETS}/${file}`);

    it('keeps the park within its download budget', () => {
        const sizeOf = (some: readonly string[]) =>
            some.reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
        const occasional = code.filter((file) => OCCASIONAL.test(file));
        const opened = code.filter((file) => OPENED.test(file));
        const elsewhere = [OCCASIONAL, OPENED, MINI, THEN];
        const always = code.filter((file) => !elsewhere.some((each) => each.test(file)));
        expect(occasional.length).toBeGreaterThan(3);
        expect(opened.length).toBe(12);
        expect(always.length).toBeGreaterThan(1);
        expect(sizeOf(always)).toBeLessThan(LIMIT + LANDS_LIMIT);
        for (const season of SEASONS) {
            const others = SEASONS.filter((each) => each !== season);
            const fetched = occasional.filter((file) => !others.some((each) => each.test(file)));
            expect(fetched.length).toBeLessThan(occasional.length);
            expect(sizeOf(fetched)).toBeLessThan(OCCASIONAL_LIMIT);
        }
        expect(sizeOf(opened)).toBeLessThan(OPENED_LIMIT);
    });

    it('keeps every recording short', () => {
        const recordings = files.filter((file) => file.endsWith('.mp3'));
        expect(recordings).toHaveLength(8);
        for (const file of recordings) expect(read(file).length).toBeLessThan(RECORDING_LIMIT);
    });

    it('tells of every public change since the first', () => {
        const changes = JSON.parse(readFileSync('dist/change-log.json', 'utf8')) as Change[];
        expect(changes.length).toBeGreaterThan(80);
        expect(changes.at(-1)?.number).toBe(1);
        for (const year of HIDDEN)
            expect(changes.filter(({ title }) => title.includes(year))).toEqual([]);
    });

    it('keeps the tiny park tiny', () => {
        const page = readFileSync('dist/mini/index.html', 'utf8');
        const fetched = files.filter((file) => page.includes(file));
        expect(fetched.length).toBeGreaterThan(2);
        const size = fetched.reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
        expect(size).toBeLessThan(MINI_LIMIT);
    });

    it.skipIf(!HIDDEN.length)('holds nothing of a year that is not public', () => {
        const pages = readdirSync('dist', { recursive: true, encoding: 'utf8' })
            .filter((path) => /\.(html|js|css)$/.test(path))
            .map((path) => readFileSync(`dist/${path}`, 'utf8'));
        for (const year of HIDDEN) {
            expect(existsSync(`dist/${year}`)).toBe(false);
            expect(files.filter((file) => file.includes(year))).toEqual([]);
            for (const page of pages) expect(page).not.toContain(`/${year}/`);
        }
        const secret = { 1955: 'Phantom Boats', 2001: 'Superstar Limo' };
        for (const year of HIDDEN)
            for (const page of pages) expect(page).not.toContain(secret[year]);
    });

    it.runIf(BUILT.length).each(BUILT)('keeps what %s adds within its own budget', (year) => {
        const others = YEARS.filter((each) => each !== year);
        const added = code.filter(
            (file) => THEN.test(file) && !others.some((other) => file.includes(other)),
        );
        const size = added.reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
        expect(added.length).toBeGreaterThan(2);
        expect(size).toBeLessThan(YEAR_LIMITS[year]);
    });

    it('leaves no trace of the developer tools', () => {
        const all = [...files.map((file) => `${ASSETS}/${file}`), 'dist/index.html'];
        for (const path of all) {
            expect(path).not.toMatch(/dev-tools|dev-panel/i);
            expect(readFileSync(path, 'utf8')).not.toMatch(
                /conductor-dev|Developer tools|VITE_DEV/i,
            );
        }
    });

    it('leaves the 3D code out of the list view', () => {
        const page = readFileSync('dist/index.html', 'utf8');
        const first = code.filter((file) => page.includes(file) && file.endsWith('.js'));
        expect(first.length).toBeGreaterThan(0);
        for (const file of first) expect(read(file).toString()).not.toContain('WebGLRenderer');
    });
});
