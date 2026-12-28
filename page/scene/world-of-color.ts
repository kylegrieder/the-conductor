import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { WORLD_OF_COLOR, WORLD_OF_COLOR_LASTS } from '../shows';
import type { Uniforms } from './materials';
import { createNightShow, secondsInto, type Build, type NightShow } from './night-show';

export const LASTS_SECONDS = WORLD_OF_COLOR_LASTS / 1000;
export const showTime = (shows: readonly Show[], now: number): number | undefined =>
    secondsInto(shows, now, WORLD_OF_COLOR, LASTS_SECONDS);

const LOAD = async (): Promise<Build> => (await import('./world-of-color-show')).buildShow;

export const createWorldOfColor = (
    map: ResortMap,
    uniforms: Uniforms,
    onArrive?: () => void,
    load = LOAD,
): NightShow =>
    createNightShow({ name: WORLD_OF_COLOR, lasts: LASTS_SECONDS, load }, map, uniforms, onArrive);
