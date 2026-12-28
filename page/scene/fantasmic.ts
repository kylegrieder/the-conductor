import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { FANTASMIC, FANTASMIC_LASTS } from '../shows';
import type { Uniforms } from './materials';
import { createNightShow, secondsInto, type Build, type NightShow } from './night-show';
import { RIVER_CLOSES, RIVER_OPENS } from './river-show';

export const FANTASMIC_SECONDS = FANTASMIC_LASTS / 1000;

// Seconds since the show began, for as long as the ships are kept for it.
export const riverTime = (shows: readonly Show[], now: number): number | undefined =>
    secondsInto(shows, now, FANTASMIC, RIVER_OPENS, -RIVER_CLOSES);

const LOAD = async (): Promise<Build> => (await import('./fantasmic-show')).buildFantasmic;

export const createFantasmic = (
    map: ResortMap,
    uniforms: Uniforms,
    onArrive?: () => void,
    load = LOAD,
): NightShow =>
    createNightShow({ name: FANTASMIC, lasts: FANTASMIC_SECONDS, load }, map, uniforms, onArrive);
