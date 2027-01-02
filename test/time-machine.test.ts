import { readFileSync } from 'node:fs';

import { FrontSide, InstancedMesh, Mesh, type BufferGeometry, type Material } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

import hosting from '../firebase.json';
import { rememberFilm, wantsFilm } from '../page/then/effects';
import { OLD_COLOURS } from '../page/1955/fantasyland';
import { FACTS } from '../page/1955/facts';
import { createGroves } from '../page/1955/groves';
import { createGuests } from '../page/1955/guests';
import { clockAt, crowdAt, DAY_MINUTES, momentAt, OPENING_MINUTE } from '../page/1955/last-day';
import type { OldPark } from '../page/1955/old-park';
import { onPlot } from '../page/1955/plots';
import { TICKETS, ticketText } from '../page/1955/tickets';
import { oldTrees } from '../page/1955/trees';
import packed from '../page/map/1955.json';
import { packMap, unpackMap } from '../page/map/packed-map';
import { skyAt } from '../page/scene/astronomy';
import { createUniforms } from '../page/scene/materials';
import { contains, points } from '../page/scene/outline';
import { dateText } from '../page/then/facts';
import extract from '../tools/ohm-1955.json';
import { park1955 } from '../tools/park-1955';

const park = unpackMap<OldPark>(packed);
const read = (path: string) => readFileSync(path, 'utf8');

const OLD_FILM = { key: 'conductor:1955-in-colour', filmedFirst: true } as const;

describe('the map of 1955', () => {
    it('matches its sources, or needs `npm run 1955`', () => {
        expect(JSON.stringify(packed)).toBe(packMap(park1955(extract)));
    });

    it('says that its raw extract is in the public domain', () => {
        expect(extract.licence).toContain('CC0');
        expect(read('page/map/LICENSE.md')).toContain('1955.json');
    });

    it('has a river with one island, and a railroad that goes all the way round', () => {
        const river = park.water.find(({ kind }) => kind === 'river');
        expect(river?.holes).toHaveLength(1);
        const loop = points(park.railroad);
        for (const id of ['castle', 'moonliner', 'mark-twain', 'dumbo', 'jungle-cruise']) {
            const [x = 0, z = 0] = park.spots[id] ?? [];
            expect(contains(loop, x, z), id).toBe(true);
        }
        for (const id of ['hotel', 'parking-lot']) {
            const [x = 0, z = 0] = park.spots[id] ?? [];
            expect(contains(loop, x, z), id).toBe(false);
        }
    });
});

describe('the cards of 1955', () => {
    it('are complete, and each has a place on the map', () => {
        for (const { id, name, was, now } of FACTS) {
            for (const text of [name, was, now]) expect(text.length, id).toBeGreaterThan(3);
            expect(park.spots[id], id).toHaveLength(2);
        }
        expect(new Set(FACTS.map(({ id }) => id)).size).toBe(FACTS.length);
    });

    it('hold nothing that had not opened by 31 December 1955', () => {
        for (const { id, opened, closed } of FACTS) {
            expect(opened, id).toMatch(/^1955(-\d\d-\d\d)?$/);
            expect(opened <= '1955-12-31', id).toBe(true);
            if (closed !== 'still here')
                expect(closed >= opened.slice(0, closed.length), id).toBe(true);
        }
        const names = FACTS.map(({ name }) => name).join();
        expect(names).not.toMatch(
            /Matterhorn|Monorail|Submarine|Skyway|Tom Sawyer|Storybook|Haunted|Pirates|Thunder|Small World|Space Mountain|Tiki|Holidayland/i,
        );
    });

    it('write a day in full and leave a bare year alone', () => {
        expect(dateText('1955-07-17')).toBe('July 17, 1955');
        expect(dateText('1966')).toBe('1966');
        expect(dateText('1966 or 1967')).toBe('1966 or 1967');
        expect(dateText('still here')).toBe('Still here');
    });
});

describe('the groves far from the park', () => {
    it('show their tops and sides to someone looking down on them', () => {
        const rows = createGroves(createUniforms()).object.children.filter(
            (part): part is Mesh<BufferGeometry, Material> =>
                part instanceof Mesh &&
                !(part instanceof InstancedMesh) &&
                part.material.side === FrontSide,
        );
        expect(rows).toHaveLength(1);
        for (const { geometry } of rows) {
            const normal = geometry.getAttribute('normal');
            const up = Array.from({ length: normal.count }, (_, i) => normal.getY(i));
            expect(up.filter((y) => y <= 0)).toEqual([]);
        }
    });
});

describe('the buildings of 1955', () => {
    it('have no tree growing through them', () => {
        expect(oldTrees(park).filter(({ x, z }) => onPlot(x, z))).toEqual([]);
    });

    it('have no guest standing in their walls or walking through them', () => {
        const ways = createGuests(park, createUniforms()).object.geometry.getAttribute('way');
        const stuck = Array.from({ length: ways.count }, (_, i) => i).filter((i) =>
            [0, 0.25, 0.5, 0.75, 1].some((share) => {
                const x = ways.getX(i) + (ways.getZ(i) - ways.getX(i)) * share;
                return onPlot(x, ways.getY(i) + (ways.getW(i) - ways.getY(i)) * share);
            }),
        );
        expect(stuck).toEqual([]);
    });

    it('lose the colours of today, or the models they come from have been repainted', () => {
        const today = ['castle', 'fantasyland-rides']
            .map((name) => read(`page/scene/${name}.ts`))
            .join();
        for (const colour of OLD_COLOURS.flatMap((swaps) => Object.keys(swaps)))
            expect(today).toContain(colour);
    });
});

describe('the tickets of 1955', () => {
    it('belong to places that have a card, and to the three letters there were', () => {
        const ids = FACTS.map(({ id }) => id);
        for (const [id, tickets] of Object.entries(TICKETS)) {
            expect(ids).toContain(id);
            for (const [letter, cents] of tickets) {
                expect(['A', 'B', 'C']).toContain(letter);
                expect([10, 25, 35, 50]).toContain(cents);
            }
        }
    });

    it('say what a price was and when, and stay away where it is unknown', () => {
        expect(ticketText('dumbo')).toBe(
            'B, worth 25¢. From the first adult ticket books, sold from October 11, 1955.',
        );
        expect(ticketText('stagecoach')).toContain('B, worth 25¢, for a covered wagon');
        expect(ticketText('peter-pan')).toContain('C, worth 35¢.');
        expect(ticketText('canal-boats')).toContain('while they still ran');
        expect(ticketText('castle')).toBeUndefined();
    });
});

describe('the 1928 film over 1955', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('is on until a visitor turns it off, and remembers that', () => {
        const kept = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => kept.get(key) ?? null,
            setItem: (key: string, value: string) => kept.set(key, value),
            removeItem: (key: string) => kept.delete(key),
        });
        expect(wantsFilm(OLD_FILM)).toBe(true);
        rememberFilm(OLD_FILM, false);
        expect(wantsFilm(OLD_FILM)).toBe(false);
        rememberFilm(OLD_FILM, true);
        expect(wantsFilm(OLD_FILM)).toBe(true);
    });

    it('is on where the browser keeps nothing', () => {
        const refuse = () => {
            throw new Error('Storage is blocked');
        };
        vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
        expect(wantsFilm(OLD_FILM)).toBe(true);
        expect(() => rememberFilm(OLD_FILM, false)).not.toThrow();
    });

    it('opens 2001 in color until a visitor asks for the film', () => {
        const kept = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => kept.get(key) ?? null,
            setItem: (key: string, value: string) => kept.set(key, value),
            removeItem: (key: string) => kept.delete(key),
        });
        const year = { key: 'conductor:2001-filmed', filmedFirst: false } as const;
        expect(wantsFilm(year)).toBe(false);
        rememberFilm(year, true);
        expect(wantsFilm(year)).toBe(true);
        expect(wantsFilm(OLD_FILM)).toBe(true);
    });
});

describe('the last day of 1955', () => {
    const altitude = (minute: number) => skyAt(momentAt(minute)).sun.altitude;

    it('runs on Pacific Standard Time', () => {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles',
            dateStyle: 'short',
            timeStyle: 'short',
        });
        expect(parts.format(momentAt(0)).replace(/\s/g, ' ')).toBe('12/31/55, 12:00 AM');
        expect(clockAt(0)).toBe('12:00 AM');
        expect(clockAt(12 * 60 + 5)).toBe('12:05 PM');
        expect(clockAt(DAY_MINUTES)).toBe('11:59 PM');
    });

    it('has nobody in the park before it opens, and a crowd by the afternoon', () => {
        const crowd = (hour: number) => crowdAt(momentAt(hour * 60));
        expect([crowd(0), crowd(3), crowd(8), crowd(DAY_MINUTES / 60)]).toEqual([0, 0, 0, 0]);
        expect(crowdAt(momentAt(OPENING_MINUTE))).toBe(1);
        expect(crowd(22.5)).toBeGreaterThan(0);
        expect(crowd(22.5)).toBeLessThan(1);
    });

    it('has the sun rise just before seven and set just before five', () => {
        const horizon = -0.83;
        expect(altitude(6 * 60 + 50)).toBeLessThan(horizon);
        expect(altitude(7 * 60 + 5)).toBeGreaterThan(horizon);
        expect(altitude(16 * 60 + 45)).toBeGreaterThan(horizon);
        expect(altitude(17 * 60 + 2)).toBeLessThan(horizon);
        // The highest it gets in midwinter, a few minutes before noon.
        expect(altitude(11 * 60 + 55)).toBeCloseTo(33, 0);
        expect(altitude(OPENING_MINUTE)).toBeGreaterThan(12);
    });
});

describe('the way out of the film', () => {
    it('is offered in words, and only while the film is on', () => {
        expect(read('page/1955/index.html')).toMatch(/id="in-colour">See it in color</);
        const styles = read('page/1955/1955.css');
        expect(styles).toMatch(/\n#in-colour \{\s*display: none;/);
        expect(styles).toMatch(/\.park-view\.filmed #in-colour \{\s*display: inline-block;/);
    });
});

describe('the way there and back', () => {
    it('is a link on each page, with a fade between them unless motion is reduced', () => {
        expect(read('page/index.html')).toMatch(/<a href="\/1955\/">Time machine: 1955<\/a>/);
        expect(read('page/1955/index.html')).toMatch(/<a [^>]*href="\/"[^>]*>Back to today<\/a>/);
        // Both pages load this sheet.
        expect(read('page/style.css')).toMatch(
            /prefers-reduced-motion: no-preference\) \{\s*@view-transition \{\s*navigation: auto;/,
        );
        expect(read('page/1955/main.ts')).toContain("'../style.css'");
    });

    it('gives the page the same strict policy as the main one', () => {
        const rules = hosting.hosting.headers;
        const policies = rules.filter(({ headers }) =>
            headers.some(({ key }) => key === 'Content-Security-Policy'),
        );
        expect(policies.map(({ source }) => source)).toEqual(['!/mini/**', '/mini/**']);
        expect(rules.find(({ source }) => source === '/1955/**')?.headers).toEqual([
            { key: 'Cache-Control', value: 'no-cache' },
        ]);
    });

    it('needs no script or style that the policy would refuse', () => {
        const page = read('page/1955/index.html');
        expect(page).not.toMatch(/<style|style="|\son\w+="|https?:\/\/(?!www\.open)/);
        for (const [tag] of page.matchAll(/<script[^>]*>/g)) expect(tag).toContain('src=');
    });
});
