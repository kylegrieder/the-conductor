import type { Intro } from '../store';

export interface FilmFrame {
    readonly intro: Intro;
    // How far the opening iris and the wave of colour reach, in screen heights.
    readonly iris: number;
    readonly wave: number;
    readonly raise: number;
    readonly grow: number;
}

// Further than any corner of the screen.
export const IN_COLOUR = 9;
const LAST_VISIBLE = 3.2;
const START_BACK = 2.4;
const WAVE_SPEED = 1.5;
const CARD_ENDS = 2.3;
const COLOUR_STARTS = 4.7;
const INTRO_ENDS = 7.4;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function introAt(seconds: number): FilmFrame {
    const intro = seconds < CARD_ENDS ? 'card' : seconds < INTRO_ENDS ? 'opening' : 'none';
    return {
        intro,
        iris: clamp((seconds - CARD_ENDS) / 1.5) ** 2 * 2.4,
        wave: Math.max(0, seconds - COLOUR_STARTS) * 1.15,
        raise: clamp((seconds - 4.1) / 0.5),
        grow: Math.max(0.12, clamp((seconds - 4.6) / 1.2)),
    };
}

export function nextWave(wave: number, film: boolean, step: number, calm: boolean): number {
    if (calm) return film ? 0 : IN_COLOUR;
    if (film) return Math.max(0, Math.min(wave, START_BACK) - step * WAVE_SPEED);
    const next = wave + step * WAVE_SPEED;
    return next >= LAST_VISIBLE ? IN_COLOUR : next;
}

export interface Film {
    move(step: number, wanted: { readonly film: boolean; readonly intro: Intro }): FilmFrame;
}

export function createFilm(calm: boolean, cardShownFor = 0): Film {
    let seconds: number | undefined;
    let begun = Math.min(cardShownFor, CARD_ENDS - 1);
    let wave = IN_COLOUR;
    return {
        move(step, { film, intro }) {
            if (intro === 'none') {
                if (seconds === undefined) wave = nextWave(wave, film, step, calm);
                else wave = film ? 0 : IN_COLOUR;
                seconds = undefined;
                return { intro, iris: IN_COLOUR, wave, raise: 1, grow: 1 };
            }
            // Asking for the card again after it has gone means starting over.
            if (intro === 'card' && (seconds ?? 0) >= CARD_ENDS) seconds = 0;
            seconds = (seconds ?? begun) + step;
            begun = 0;
            return introAt(seconds);
        },
    };
}
