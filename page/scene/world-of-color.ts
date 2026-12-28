import { Group } from 'three';

import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { WORLD_OF_COLOR, WORLD_OF_COLOR_LASTS } from '../shows';
import { fetchLater } from './fetch-later';
import type { Uniforms } from './materials';
import type { WaterShow } from './world-of-color-show';

const SECOND = 1000;
export const LASTS_SECONDS = WORLD_OF_COLOR_LASTS / SECOND;
// Guests start to gather by the water about this long before.
const GATHER_SECONDS = 30 * 60;

// Seconds since tonight's show began, which are below zero while guests gather for it.
export function showTime(shows: readonly Show[], now: number): number | undefined {
    const times = shows
        .filter(({ name }) => name === WORLD_OF_COLOR)
        .map(({ at }) => (now - at) / SECOND)
        .filter((seconds) => seconds >= -GATHER_SECONDS && seconds < LASTS_SECONDS);
    return times.length ? Math.max(...times) : undefined;
}

type Build = (map: ResortMap, uniforms: Uniforms) => WaterShow;
// A download of its own, because the show is only on for an hour of the night.
const LOAD = async (): Promise<Build> => (await import('./world-of-color-show')).buildShow;

// Live, or standing still in each scene, or held on one picture from beginning to end.
export type Pace = 'live' | 'still' | 'held';
// Scenes that rushed past would flash far faster than is safe for some people to look at.
export const paceOf = (calm: boolean, hurried: boolean): Pace =>
    hurried ? 'held' : calm ? 'still' : 'live';

const [LEAP_SECONDS, STEADY_MS] = [5, 500];
// Says whether the time shown is being dragged along, or was until a moment ago.
export function createLeaps(): (seconds: number, watched?: Show) => boolean {
    let offset: number | undefined;
    let steadyFrom = -Infinity;
    let known: Show | undefined;
    return (seconds, watched) => {
        const now = performance.now();
        // A show that has just been chosen starts afresh, rather than on the picture for dragging
        if (watched && watched !== known) [offset, steadyFrom] = [undefined, -Infinity];
        known = watched;
        // Measured against real time, because an idle page may go half a minute without a frame
        const ahead = seconds - now / 1000;
        const leapt = Math.abs(ahead - (offset ?? ahead)) > LEAP_SECONDS;
        if (leapt) steadyFrom = now + STEADY_MS;
        offset = ahead;
        return now < steadyFrom;
    };
}

export interface WorldOfColor {
    readonly object: Group;
    move(shows: readonly Show[], now: number, holidays: boolean, pace: Pace, watched?: Show): void;
    stop(): void;
}

export function createWorldOfColor(
    map: ResortMap,
    uniforms: Uniforms,
    onArrive?: () => void,
    load = LOAD,
): WorldOfColor {
    const object = new Group();
    object.name = 'world of color';
    object.visible = false;
    const later = fetchLater('World of Color', load, onArrive);
    const leaping = createLeaps();
    let show: WaterShow | undefined;
    return {
        object,
        move(shows, now, holidays, pace, watched) {
            const seconds = showTime(shows, now);
            object.visible = seconds !== undefined;
            if (seconds === undefined) return;
            const build = show ? undefined : later.get();
            if (build) {
                show = build(map, uniforms);
                object.add(show.object);
            }
            const share = Math.min(1 + seconds / GATHER_SECONDS, 1);
            const steady = leaping(seconds, watched) ? 'held' : pace;
            const time = uniforms.time.value;
            show?.move({
                seconds,
                gathered: share,
                holidays,
                pace: steady,
                quick: watched !== undefined,
                time,
            });
        },
        stop: later.stop,
    };
}
