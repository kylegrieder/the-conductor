import { Group } from 'three';

import type { ParkSnapshot, Show } from '../../shared/contract';
import {
    DREAMS_COME_TRUE,
    HALLOWEEN_SCREAMS,
    HOLIDAY_FIREWORKS,
    HOLIDAY_PROJECTIONS,
    lightsCastle,
    showLasts,
} from '../shows';
import { fireworksAt } from '../timeline';
import type { CastleLights } from './castle-lights';
import { fetchLater } from './fetch-later';
import type { FireworksStyle } from './firework-bursts';
import type { Uniforms } from './materials';
import { createLeaps, type Pace } from './night-show';

export type CastleStyle = 'screams' | 'dreams' | 'holiday';
const STYLES: Readonly<Record<string, CastleStyle>> = {
    [HALLOWEEN_SCREAMS]: 'screams',
    [DREAMS_COME_TRUE]: 'dreams',
    [HOLIDAY_FIREWORKS]: 'holiday',
    [HOLIDAY_PROJECTIONS]: 'holiday',
};

export interface CastleNight {
    readonly style: CastleStyle;
    readonly seconds: number;
    readonly lasts: number;
}

// The show over the castle at a moment, which goes on some nights without any fireworks.
export function castleNight(shows: readonly Show[], now: number): CastleNight | undefined {
    for (const show of shows) {
        const style = lightsCastle(show) ? STYLES[show.name] : undefined;
        const lasts = showLasts(show) ?? 0;
        if (style && now >= show.at && now < show.at + lasts)
            return { style, seconds: (now - show.at) / 1000, lasts: lasts / 1000 };
    }
    return undefined;
}

// Halloween Screams opens with two minutes of projections alone.
const beforeFireworks = (night: CastleNight | undefined): boolean =>
    night?.style === 'screams' && night.seconds < 120;

export const burstsAt = (snapshot: ParkSnapshot | undefined, at: number): boolean =>
    fireworksAt(snapshot, at) && !beforeFireworks(castleNight(snapshot?.shows ?? [], at));

export const FIREWORKS_OF: Readonly<Record<CastleStyle, FireworksStyle>> = {
    screams: { colours: ['#ff2a14', '#ff9a2a', '#ffc24a', '#5cff4a', '#a03aff'], comets: 0.4 },
    dreams: { colours: ['#ffd257', '#ffffff', '#6fc3ff', '#b98cff', '#ff5f6d'], comets: 0.35 },
    holiday: { colours: ['#ffffff', '#ff4a4a', '#5dff8a', '#9fd8ff', '#ffd257'], comets: 0.2 },
};

// The seconds of real time that the light takes to come up, however fast the show's own time goes.
const COMES_UP = 1;

const LOAD = async () => (await import('./castle-lights')).createCastleLights;

export interface CastleShow {
    readonly object: Group;
    move(night: CastleNight | undefined, pace: Pace, watched?: Show): void;
    stop(): void;
}

export function createCastleShow(
    uniforms: Uniforms,
    redraw?: () => void,
    load: () => Promise<(uniforms: Uniforms) => CastleLights> = LOAD,
): CastleShow {
    const object = new Group();
    object.name = 'castle show';
    object.visible = false;
    const later = fetchLater('The show on the castle', load, redraw);
    const leaping = createLeaps();
    let lights: CastleLights | undefined;
    let [lit, last] = [0, 0];
    return {
        object,
        move(night, pace, watched) {
            const now = performance.now() / 1000;
            const since = now - last;
            last = now;
            object.visible = night !== undefined;
            if (!night) {
                lit = 0;
                return;
            }
            const build = lights ? undefined : later.get();
            if (build) {
                lights = build(uniforms);
                object.add(lights.object);
            }
            const dragged = leaping(night.seconds, watched);
            lit = Math.min(lit + Math.min(since, 0.1) / COMES_UP, 1);
            // A page that keeps still draws only when asked, and would stop half-way
            if (dragged || lit < 1) redraw?.();
            lights?.move(night, dragged ? 'held' : pace, uniforms.time.value, lit);
        },
        stop: later.stop,
    };
}
