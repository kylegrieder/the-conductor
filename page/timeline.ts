import { STEP_MS, type ParkSnapshot, type Show } from '../shared/contract';
import { parkNow } from '../shared/park-now';
import { calendarDay, clockAt, laterToday } from '../shared/ride-rows';
import { trafficNote } from '../shared/traffic';
import { isWatching, SHOW_SPEED, showLasts } from './shows';
import type { AppState } from './store';

export const STEPS_BACK = 288;
const DAY_MS = STEPS_BACK * STEP_MS;
const DAY_PLAYS_IN = 32;
const REST_PLAYS_AT = 0.5;

export interface Range {
    readonly from: number;
    readonly now: number;
    readonly to: number;
}
export interface Point {
    readonly at: number;
    readonly wait: number | null;
}
export type TimelineButton = 'day' | 'rest' | 'show' | 'now';
type Change = Pick<AppState, 'at' | 'playing'> & Partial<Pick<AppState, 'watching'>>;

const LIVE: Change = { at: undefined, playing: undefined, watching: undefined };

export function rangeOf(snapshot: ParkSnapshot | undefined, now: number): Range {
    const ahead = (snapshot?.forecast ?? []).flatMap(({ points }) =>
        laterToday(points, now).map(({ at }) => at),
    );
    // The last show of the night can end after the last forecast.
    const shows = (snapshot?.shows ?? [])
        .filter(({ at }) => calendarDay(at) === calendarDay(now))
        .map((show) => show.at + (showLasts(show) ?? -Infinity));
    return { from: now - DAY_MS, now, to: Math.max(now, ...ahead, ...shows) };
}

// A show that is given is kept only while the chosen moment is still within it.
export function choose({ from, now, to }: Range, at: number, watching?: Show): Change {
    if (Math.abs(at - now) <= STEP_MS / 2) return LIVE;
    const chosen = Math.min(Math.max(at, from), to);
    const kept = isWatching({ watching, at: chosen }) ? watching : undefined;
    return { at: chosen, playing: undefined, watching: kept };
}

export function pressTimeline(state: AppState, button: TimelineButton): Partial<AppState> {
    if (button === 'now') return LIVE;
    if (state.playing === button) return { playing: undefined };
    if (button === 'show') return isWatching(state) ? { playing: 'show' } : {};
    const { from, now, to } = rangeOf(state.snapshot, state.now);
    const { at } = state;
    if (button === 'day') {
        return {
            playing: 'day',
            at: at !== undefined && at < now ? at : from,
            watching: undefined,
        };
    }
    return {
        playing: 'rest',
        at: at !== undefined && at > now && at < to ? at : now,
        watching: undefined,
    };
}

function playShow({ watching, at = 0 }: AppState, seconds: number): Partial<AppState> {
    if (!watching) return { playing: undefined };
    const end = watching.at + (showLasts(watching) ?? 0);
    const next = at + seconds * SHOW_SPEED * 1000;
    return next < end ? { at: next } : { at: end, playing: undefined, watching: undefined };
}

export function advance(state: AppState, seconds: number): Partial<AppState> {
    if (state.playing === 'show') return playShow(state, seconds);
    const { from, now, to } = rangeOf(state.snapshot, state.now);
    const share = state.playing === 'rest' ? REST_PLAYS_AT : 1;
    const at = Math.max(state.at ?? now, from) + (seconds * share * DAY_MS) / DAY_PLAYS_IN;
    if (state.playing === 'day') return at >= now ? LIVE : { at };
    return at >= to ? { at: to, playing: undefined } : { at };
}

function mean(waits: readonly number[]): number | null {
    return waits.length ? waits.reduce((total, wait) => total + wait, 0) / waits.length : null;
}

export function averages(snapshot: ParkSnapshot): {
    readonly measured: readonly Point[];
    readonly forecast: readonly Point[];
} {
    const measured = Array.from({ length: STEPS_BACK + 1 }, (_, i) => ({
        at: snapshot.end - (STEPS_BACK - i) * STEP_MS,
        wait: mean(
            snapshot.rides.flatMap(({ series }) =>
                (series[i] ?? -1) >= 0 ? [series[i] ?? 0] : [],
            ),
        ),
    }));
    const ahead = snapshot.forecast.flatMap(({ points }) => laterToday(points, snapshot.end));
    const byHour = Map.groupBy(ahead, ({ at }) => at);
    const forecast = [...byHour]
        .map(([at, points]) => ({ at, wait: mean(points.map(({ wait }) => wait)) }))
        .sort((a, b) => a.at - b.at);
    return { measured, forecast };
}

// What the page calls a show, because the fireworks change their name with the season.
export const nameOf = ({ kind, name }: Show): string => (kind === 'fireworks' ? 'Fireworks' : name);

// Goes by when it begins, so that the words don't change while it plays past the present.
function titleOf(show: Show, now: number): string {
    const past = calendarDay(show.at) === calendarDay(now) ? 'earlier today' : 'yesterday';
    return `${nameOf(show)}, ${show.at > now ? 'later today' : past}`;
}

export function describeTime(state: AppState): {
    readonly clock: string;
    readonly detail: string;
    readonly traffic: string;
} {
    const { snapshot, now, at, watching } = state;
    const shown = at ?? now;
    const past = calendarDay(shown) === calendarDay(now) ? 'Earlier today' : 'Yesterday';
    const when = at === undefined ? 'Now' : at > now ? 'Forecast' : past;
    const { rides, average, traffic } = parkNow(snapshot, now, at);
    const waiting = rides.some(({ kind }) => kind === 'wait' || kind === 'forecast');
    const waits = waiting ? `${when}, average ${Math.round(average)} min` : when;
    const detail = watching && isWatching(state) ? titleOf(watching, now) : waits;
    return { clock: clockAt(shown), detail, traffic: trafficNote(traffic, shown < now) };
}

export const fireworksAt = (snapshot: ParkSnapshot | undefined, at: number): boolean =>
    (snapshot?.shows ?? []).some(
        (show) =>
            show.kind === 'fireworks' && at >= show.at && at < show.at + (showLasts(show) ?? 0),
    );
