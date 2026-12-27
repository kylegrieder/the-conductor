import { STEP_MS, type ParkSnapshot } from '../shared/contract';
import { parkNow } from '../shared/park-now';
import { calendarDay, clockAt, laterToday } from '../shared/ride-rows';
import { trafficNote } from '../shared/traffic';
import type { AppState } from './store';

export const WORLD_OF_COLOR = 'World of Color';

export const STEPS_BACK = 288;
const DAY_MS = STEPS_BACK * STEP_MS;
const DAY_PLAYS_IN = 32;
const REST_PLAYS_AT = 0.5;
const FIREWORKS_LAST_MS = 16 * 60_000;

export interface Range {
    readonly from: number;
    readonly now: number;
    readonly to: number;
}
export interface Point {
    readonly at: number;
    readonly wait: number | null;
}
export type TimelineButton = 'day' | 'rest' | 'now';
type Change = Pick<AppState, 'at' | 'playing'>;

const LIVE: Change = { at: undefined, playing: undefined };

export function rangeOf(snapshot: ParkSnapshot | undefined, now: number): Range {
    const ahead = (snapshot?.forecast ?? []).flatMap(({ points }) =>
        laterToday(points, now).map(({ at }) => at),
    );
    return { from: now - DAY_MS, now, to: Math.max(now, ...ahead) };
}

export function choose({ from, now, to }: Range, at: number): Change {
    if (Math.abs(at - now) <= STEP_MS / 2) return LIVE;
    return { at: Math.min(Math.max(at, from), to), playing: undefined };
}

export function pressTimeline(state: AppState, button: TimelineButton): Partial<AppState> {
    if (button === 'now') return LIVE;
    if (state.playing === button) return { playing: undefined };
    const { from, now, to } = rangeOf(state.snapshot, state.now);
    const { at } = state;
    if (button === 'day') return { playing: 'day', at: at !== undefined && at < now ? at : from };
    return { playing: 'rest', at: at !== undefined && at > now && at < to ? at : now };
}

export function advance(state: AppState, seconds: number): Partial<AppState> {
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

export function marksFor(
    { shows }: ParkSnapshot,
    { from, now, to }: Range,
): readonly { readonly at: number; readonly text: string }[] {
    return shows
        .filter(
            ({ at, kind, name }) =>
                at > from && at < to && (kind !== 'show' || at > now || name === WORLD_OF_COLOR),
        )
        .map(({ at, kind, name }) => ({ at, text: kind === 'fireworks' ? 'Fireworks' : name }));
}

export function describeTime({ snapshot, now, at }: AppState): {
    readonly clock: string;
    readonly detail: string;
    readonly traffic: string;
} {
    const shown = at ?? now;
    const past = calendarDay(shown) === calendarDay(now) ? 'Earlier today' : 'Yesterday';
    const when = at === undefined ? 'Now' : at > now ? 'Forecast' : past;
    const { rides, average, traffic } = parkNow(snapshot, now, at);
    const waiting = rides.some(({ kind }) => kind === 'wait' || kind === 'forecast');
    const detail = waiting ? `${when}, average ${Math.round(average)} min` : when;
    return { clock: clockAt(shown), detail, traffic: trafficNote(traffic, shown < now) };
}

export const fireworksAt = (snapshot: ParkSnapshot | undefined, at: number): boolean =>
    (snapshot?.shows ?? []).some(
        (show) => show.kind === 'fireworks' && at >= show.at && at < show.at + FIREWORKS_LAST_MS,
    );
