import { aboard } from '../ride-alongs';
import type { AppState } from '../store';

const SECOND = 1000;
const DAY_S = 86_400;
// The parks are always closed by then, so nobody sees everything start its day over.
const DAY_STARTS_S = 4 * 3600;
// Short of the next night, when the clocks may change.
const KNOWN_MS = 20 * 3_600_000;
// Further from the clock than this, the visitor has chosen another moment.
const SLACK_MS = 1500;

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
});

let started = NaN;
// Counted afresh each day, because a shader cannot tell apart the moments of a longer count.
export function daySeconds(ms: number): number {
    if (!(ms >= started && ms < started + KNOWN_MS)) {
        const [hours = 0, minutes = 0, seconds = 0] = clock.format(ms).split(':').map(Number);
        const since = (hours * 60 + minutes) * 60 + seconds - DAY_STARTS_S;
        started = Math.floor(ms / SECOND) * SECOND - ((since + DAY_S) % DAY_S) * SECOND;
    }
    return (ms - started) / SECOND;
}

// Quicker than a replay at 60 times, and slow enough to follow in a day that takes half a minute.
export const WHOLE_DAY_SPEED = 80;

type Playing = Pick<AppState, 'playing' | 'replay' | 'riding' | 'bare'>;

const isReplaying = ({ playing }: Playing): boolean => playing !== undefined && playing !== 'show';
export const isWholeDay = (state: Playing): boolean => isReplaying(state) && state.replay === 'day';
// Whether lit doors would open and close often enough to flash.
export const isDazzling = (state: Playing): boolean => isReplaying(state) && state.replay !== 12;

// How fast everything moves while it cannot keep to the map's clock.
export function freePace(state: Playing): number | undefined {
    if (aboard(state)) return 1;
    return isWholeDay(state) ? WHOLE_DAY_SPEED : undefined;
}

// A paused show holds everything still, its lights and dancers too.
export const isPaused = ({ watching, playing }: Pick<AppState, 'watching' | 'playing'>): boolean =>
    watching !== undefined && !playing;

export interface Motion {
    // The time that the map shows.
    read(state: AppState, elapsedMs: number, calm: boolean): number;
    // Where everything has got to by then, in seconds.
    move(state: Playing, now: number, step: number, pace?: number): number;
}

export function createMotion(): Motion {
    let [shown, given] = [NaN, NaN];
    let seconds = NaN;
    return {
        read(state, elapsedMs, calm) {
            const { at, playing } = state;
            if (at === undefined || playing || calm || isPaused(state)) {
                shown = given = at ?? NaN;
                return at ?? Date.now();
            }
            // At the end of the day the timeline gives no more times, and the park waits with it
            shown = Math.min(shown + elapsedMs, Math.max(shown, given + SLACK_MS));
            // The timeline gives a new time only once a second, which would look jerky
            if (at !== given && !(Math.abs(shown - at) < SLACK_MS)) shown = at;
            given = at;
            return shown;
        },
        move(state, now, step, pace = 1) {
            const free = freePace(state) ?? (pace === 1 ? undefined : 1);
            const isFree = free !== undefined && !Number.isNaN(seconds);
            seconds = isFree ? seconds + step * free * pace : daySeconds(now);
            return seconds;
        },
    };
}
