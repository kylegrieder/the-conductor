import { describe, expect, it } from 'vitest';

import { createFilm, IN_COLOUR, introAt, nextWave } from '../page/scene/film';

const run = (film: ReturnType<typeof createFilm>, seconds: number, wanted: { film: boolean }) => {
    let frame = film.move(0, { ...wanted, intro: 'none' });
    for (let i = 0; i < seconds * 60; i++) frame = film.move(1 / 60, { ...wanted, intro: 'none' });
    return frame;
};

describe('the 1928 look', () => {
    it('spreads out from the conductor, and back again', () => {
        const film = createFilm(false);
        expect(run(film, 0, { film: false }).wave).toBe(IN_COLOUR);
        const halfway = run(film, 0.5, { film: true }).wave;
        expect(halfway).toBeGreaterThan(0);
        expect(halfway).toBeLessThan(3);
        expect(run(film, 4, { film: true }).wave).toBe(0);
        expect(run(film, 4, { film: false }).wave).toBe(IN_COLOUR);
    });

    it('changes at once when motion is reduced', () => {
        expect(nextWave(IN_COLOUR, true, 1 / 60, true)).toBe(0);
        expect(nextWave(0, false, 1 / 60, true)).toBe(IN_COLOUR);
    });
});

describe('the intro', () => {
    it('opens in black and white, then turns to colour', () => {
        expect(introAt(0)).toMatchObject({ intro: 'opening', iris: 0, wave: 0 });
        expect(introAt(1.7)).toMatchObject({ intro: 'opening', wave: 0, raise: 0 });
        expect(introAt(1.7).iris).toBeGreaterThan(1);
        expect(introAt(3.7).wave).toBeGreaterThan(1);
        expect(introAt(5.2).intro).toBe('none');
    });

    it('holds the card for as long as it is being read', () => {
        const film = createFilm(false);
        const frames = Array.from({ length: 600 }, () =>
            film.move(0.1, { film: false, intro: 'card' }),
        );
        expect(frames.every(({ intro, iris }) => intro === 'card' && iris === 0)).toBe(true);
        expect(film.move(0.05, { film: false, intro: 'opening' }).iris).toBeLessThan(0.1);
    });

    it('is over in about five seconds, in colour with the columns full', () => {
        const film = createFilm(false);
        let intro: 'none' | 'card' | 'opening' = 'opening';
        let seconds = 0;
        while (intro !== 'none' && seconds < 20) {
            intro = film.move(0.05, { film: false, intro }).intro;
            seconds += 0.05;
        }
        expect(seconds).toBeGreaterThan(4);
        expect(seconds).toBeLessThan(6);
        expect(film.move(0.05, { film: false, intro })).toMatchObject({ wave: IN_COLOUR, grow: 1 });
    });

    it('stops at once when skipped, and starts over when replayed halfway', () => {
        const film = createFilm(false);
        for (let i = 0; i < 40; i++) film.move(0.05, { film: false, intro: 'opening' });
        expect(film.move(0.05, { film: false, intro: 'card' }).iris).toBe(0);
        expect(film.move(0.05, { film: false, intro: 'opening' }).iris).toBeLessThan(0.1);
        expect(film.move(0.05, { film: false, intro: 'none' })).toMatchObject({ wave: IN_COLOUR });
    });
});
