import { Group } from 'three';

import type { Show } from '../../shared/contract';
import { DREAMS_COME_TRUE, HALLOWEEN_SCREAMS, showLasts } from '../shows';
import type { CastleLights } from './castle-lights';
import { fetchLater } from './fetch-later';
import type { FireworksStyle } from './fireworks';
import type { Uniforms } from './materials';
import type { Pace } from './world-of-color';

export type CastleStyle = 'screams' | 'dreams' | 'holiday';
const STYLES: Readonly<Record<string, CastleStyle>> = {
    [HALLOWEEN_SCREAMS]: 'screams',
    [DREAMS_COME_TRUE]: 'dreams',
    'Holiday fireworks': 'holiday',
};

export const isOnCastle = ({ name }: Show): boolean => Object.hasOwn(STYLES, name);

export interface CastleNight {
    readonly style: CastleStyle;
    readonly seconds: number;
    readonly lasts: number;
}

// The show over the castle at a moment, which goes on some nights without any fireworks.
export function castleNight(shows: readonly Show[], now: number): CastleNight | undefined {
    for (const show of shows) {
        const style = isOnCastle(show) ? STYLES[show.name] : undefined;
        const lasts = showLasts(show) ?? 0;
        if (style && now >= show.at && now < show.at + lasts)
            return { style, seconds: (now - show.at) / 1000, lasts: lasts / 1000 };
    }
    return undefined;
}

// Halloween Screams opens with two minutes of projections alone.
export const beforeFireworks = (night: CastleNight | undefined): boolean =>
    night?.style === 'screams' && night.seconds < 120;

export const FIREWORKS_OF: Readonly<Record<CastleStyle, FireworksStyle>> = {
    screams: { colours: ['#ff2a14', '#ff9a2a', '#ffc24a', '#5cff4a', '#a03aff'], comets: 0.4 },
    dreams: { colours: ['#ffd257', '#ffffff', '#6fc3ff', '#b98cff', '#ff5f6d'], comets: 0.35 },
    holiday: { colours: ['#ffffff', '#ff4a4a', '#5dff8a', '#9fd8ff', '#ffd257'], comets: 0.2 },
};

const LOAD = async () => (await import('./castle-lights')).createCastleLights;

export interface CastleShow {
    readonly object: Group;
    move(night: CastleNight | undefined, pace: Pace): void;
    stop(): void;
}

export function createCastleShow(
    uniforms: Uniforms,
    onArrive?: () => void,
    load: () => Promise<(uniforms: Uniforms) => CastleLights> = LOAD,
): CastleShow {
    const object = new Group();
    object.name = 'castle show';
    object.visible = false;
    const later = fetchLater('The show on the castle', load, onArrive);
    let lights: CastleLights | undefined;
    return {
        object,
        move(night, pace) {
            object.visible = night !== undefined;
            if (!night) return;
            const build = lights ? undefined : later.get();
            if (build) {
                lights = build(uniforms);
                object.add(lights.object);
            }
            lights?.move(night, pace, uniforms.time.value);
        },
        stop: later.stop,
    };
}
