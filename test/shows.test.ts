import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toShows } from '../functions/src/feed/shows';

const written: string[] = [];
beforeEach(() => {
    written.length = 0;
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
        written.push(String(chunk));
        return true;
    });
});

const one = (name: string) => toShows([{ name, starts: [5] }], 'dl');

describe('toShows', () => {
    it('names and types the holiday fireworks', () => {
        expect(one('"Believe...In Holiday Magic" Fireworks Spectacular')).toEqual([
            { name: 'Holiday fireworks', park: 'dl', at: 5, kind: 'fireworks' },
        ]);
    });

    it.each([
        ['Fantasmic!', 'Fantasmic!', 'show'],
        ['WORLD OF COLOR Happiness!', 'World of Color', 'show'],
        ['"A Christmas Fantasy" Christmas Fantasy Parade', 'A Christmas Fantasy Parade', 'parade'],
        ['Magic Happens Parade', 'Magic Happens', 'parade'],
        ['Disney ¡Viva Navidad! Street Party', '¡Viva Navidad!', 'parade'],
    ])('lists %s as %s', (raw, name, kind) => {
        expect(one(raw)[0]).toMatchObject({ name, kind });
    });

    it.each([
        ['Summer Fireworks™', 'Summer Fireworks', 'fireworks'],
        ['“Invented” Parade®', 'Invented Parade', 'parade'],
        ['Invented Spectacular', 'Invented Spectacular', 'show'],
    ])('includes and logs the unlisted %s', (raw, name, kind) => {
        expect(one(raw)[0]).toMatchObject({ name, kind });
        expect(written.join('')).toContain('shows.unlisted');
    });

    it.each(['The Dapper Dans', 'Clock Parade and Projection Show'])('leaves out %s', (name) => {
        expect(one(name)).toEqual([]);
    });

    it('returns one show per start, in time order', () => {
        const shows = toShows([{ name: 'Fantasmic!', starts: [9, Number.NaN, 3] }], 'dl');
        expect(shows.map((s) => s.at)).toEqual([3, 9]);
    });
});
