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
const COLOUR_STARTS = 2.4;
const INTRO_ENDS = 5.1;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function introAt(seconds: number): FilmFrame {
    return {
        intro: seconds < INTRO_ENDS ? 'opening' : 'none',
        iris: clamp(seconds / 1.5) ** 2 * 2.4,
        wave: Math.max(0, seconds - COLOUR_STARTS) * 1.15,
        raise: clamp((seconds - 1.8) / 0.5),
        grow: Math.max(0.12, clamp((seconds - 2.3) / 1.2)),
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

export function createFilm(calm: boolean): Film {
    let seconds: number | undefined;
    let wave = IN_COLOUR;
    return {
        move(step, { film, intro }) {
            if (intro === 'none') {
                if (seconds === undefined) wave = nextWave(wave, film, step, calm);
                else wave = film ? 0 : IN_COLOUR;
                seconds = undefined;
                return { intro, iris: IN_COLOUR, wave, raise: 1, grow: 1 };
            }
            if (intro === 'card') {
                seconds = 0;
                return { ...introAt(0), intro };
            }
            seconds = (seconds ?? 0) + step;
            return introAt(seconds);
        },
    };
}
