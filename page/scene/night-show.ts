import { Group, type Object3D } from 'three';

import type { Show } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { fetchLater } from './fetch-later';
import type { Uniforms } from './materials';

const SECOND = 1000;
// Guests start to gather about this long before.
const GATHER_SECONDS = 30 * 60;

// Seconds since tonight's show of this name began, which are below zero while guests gather for it.
export function secondsInto(
    shows: readonly Show[],
    now: number,
    wanted: string,
    lasts: number,
    before = GATHER_SECONDS,
): number | undefined {
    const times = shows
        .filter(({ name }) => name === wanted)
        .map(({ at }) => (now - at) / SECOND)
        .filter((seconds) => seconds >= -before && seconds < lasts);
    return times.length ? Math.max(...times) : undefined;
}

// Live, or standing still in each scene, or held on one picture from beginning to end.
export type Pace = 'live' | 'still' | 'held';
// Scenes that rushed past would flash far faster than is safe for some people to look at.
export const paceOf = (calm: boolean, hurried: boolean): Pace =>
    hurried ? 'held' : calm ? 'still' : 'live';

const [LEAP_SECONDS, STEADY_MS] = [5, 500];
// Says whether the time shown is being dragged along, or was until a moment ago.
export function createLeaps(): (seconds: number, watched?: Show) => boolean {
    let offset: number | undefined;
    let last: number | undefined;
    let steadyFrom = -Infinity;
    let known: Show | undefined;
    return (seconds, watched) => {
        const now = performance.now();
        // A show that has just been chosen starts afresh, rather than on the picture for dragging
        if (watched && watched !== known) [offset, steadyFrom] = [undefined, -Infinity];
        known = watched;
        // Measured against real time, because an idle page may go half a minute without a frame
        const ahead = seconds - now / 1000;
        // A time that stays where it was put is not being dragged, however long ago that was
        const leapt = seconds !== last && Math.abs(ahead - (offset ?? ahead)) > LEAP_SECONDS;
        if (leapt) steadyFrom = now + STEADY_MS;
        [offset, last] = [ahead, seconds];
        return now < steadyFrom;
    };
}

export interface Now {
    readonly seconds: number;
    // How many of the audience have come, from none to all.
    readonly gathered: number;
    readonly holidays: boolean;
    readonly pace: Pace;
    // Whether the show is being played through faster than it runs.
    readonly quick: boolean;
    // The clock that the lights keep, whatever pace the day is played at.
    readonly time: number;
    // Whether the ships that play in it are there, and not away with someone who rides along.
    readonly ships: boolean;
}
export interface Production {
    readonly object: Object3D;
    move(now: Now): void;
}
export type Build = (map: ResortMap, uniforms: Uniforms) => Production;

export interface NightShow {
    readonly object: Group;
    move(
        shows: readonly Show[],
        now: number,
        holidays: boolean,
        pace: Pace,
        watched?: Show,
        quick?: boolean,
        ships?: boolean,
    ): void;
    stop(): void;
}

interface About {
    readonly name: string;
    // In seconds.
    readonly lasts: number;
    // A download of its own, because a show is only on for an hour of the night.
    readonly load: () => Promise<Build>;
}

export function createNightShow(
    { name, lasts, load }: About,
    map: ResortMap,
    uniforms: Uniforms,
    redraw?: () => void,
): NightShow {
    const object = new Group();
    object.name = name.toLowerCase();
    object.visible = false;
    const later = fetchLater(name, load, redraw);
    const leaping = createLeaps();
    let show: Production | undefined;
    return {
        object,
        move(shows, now, holidays, pace, watched, quick = watched !== undefined, ships = true) {
            const seconds = secondsInto(shows, now, name, lasts);
            object.visible = seconds !== undefined;
            if (seconds === undefined) return;
            const build = show ? undefined : later.get();
            if (build) {
                show = build(map, uniforms);
                object.add(show.object);
            }
            // Asked every time, because it has to know where the time was before the show arrives
            const dragged = leaping(seconds, watched);
            // A page that keeps still draws only when asked, and would stop on that picture
            if (show && dragged) redraw?.();
            show?.move({
                seconds,
                gathered: Math.min(1 + seconds / GATHER_SECONDS, 1),
                holidays,
                pace: dragged ? 'held' : pace,
                quick,
                time: uniforms.time.value,
                ships,
            });
        },
        stop: later.stop,
    };
}
