import {
    CLOSED,
    DOWN,
    NOT_OBSERVED,
    OPEN_NO_WAIT,
    SAMPLES,
    STEP_MS,
    type ForecastPoint,
    type Park,
    type ParkSnapshot,
} from './contract';
import { RIDES } from './rides';
import { isWait, STALE_MS } from './ride-rows';
import { parkedAt } from './parking';
import { trafficAt, type Traffic } from './traffic';
import { weatherAt } from './weather';

export type RideLook = { readonly id: string } & (
    | { readonly kind: 'wait' | 'forecast'; readonly minutes: number }
    | { readonly kind: 'open' | 'down' | 'closed' | 'unknown' | 'no-forecast' }
);

export interface ParkNow {
    readonly rides: readonly RideLook[];
    readonly average: number;
    readonly openShare: number;
    readonly crowd: number;
    readonly crowds: Readonly<Record<Park, number>>;
    readonly downtown: number;
    readonly lamps: number;
    readonly cloud: number;
    readonly rain: number;
    readonly wet: number;
    readonly traffic: Traffic;
    // How much of the guests' parking is taken, from 0 to 1.
    readonly parked: number;
}

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});

function anaheimHour(now: number): number {
    const parts = clock.formatToParts(now);
    const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value ?? 0);
    return part('hour') + part('minute') / 60;
}

const PARKS = new Map(RIDES.map(({ id, park }) => [id, park]));

const HOUR_MS = 3_600_000;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function rideLook(id: string, sample: number): RideLook {
    if (isWait(sample)) return { id, kind: 'wait', minutes: sample };
    if (sample === DOWN) return { id, kind: 'down' };
    if (sample === CLOSED) return { id, kind: 'closed' };
    if (sample === OPEN_NO_WAIT) return { id, kind: 'open' };
    return { id, kind: 'unknown' };
}

// Straight lines between the hourly points the source sends, and nothing beyond them.
function forecastLook(id: string, points: readonly ForecastPoint[], at: number): RideLook {
    const after = points.findIndex((point) => point.at >= at);
    const to = points[after];
    if (!to) return { id, kind: 'no-forecast' };
    const from = points[after - 1] ?? to;
    if (from === to && to.at - at > HOUR_MS) return { id, kind: 'no-forecast' };
    const share = to.at === from.at ? 0 : (at - from.at) / (to.at - from.at);
    return { id, kind: 'forecast', minutes: from.wait + (to.wait - from.wait) * share };
}

// Live, the last sample stands until it is too old to trust, but a past gap must stay a gap.
function sampleAt(
    { end }: ParkSnapshot,
    series: readonly number[],
    at: number,
    live: boolean,
): number {
    if (at - end > (live ? STALE_MS : 2 * STEP_MS)) return NOT_OBSERVED;
    const index = SAMPLES - 1 + Math.min(Math.round((at - end) / STEP_MS), 0);
    return series[index] ?? NOT_OBSERVED;
}

function rideLooks(snapshot: ParkSnapshot, now: number, at: number): RideLook[] {
    const forecasts = new Map(snapshot.forecast.map(({ id, points }) => [id, points]));
    return snapshot.rides
        .filter(({ id }) => PARKS.has(id))
        .map(({ id, series }) =>
            at > now
                ? forecastLook(id, forecasts.get(id) ?? [], at)
                : rideLook(id, sampleAt(snapshot, series, at, at === now)),
        );
}

// How busy the shops usually are by hour, which is a guess because nobody publishes a count.
const DOWNTOWN_DAY = [
    [0, 0.25],
    [1, 0],
    [7, 0],
    [8, 0.1],
    [10, 0.4],
    [12, 0.7],
    [15, 0.7],
    [18, 1],
    [21, 1],
    [23, 0.6],
    [24, 0.25],
] as const;

export function downtownCrowd(now: number, parks: number): number {
    const hour = anaheimHour(now);
    const next = DOWNTOWN_DAY.findIndex(([at]) => at > hour);
    const [from, to] = [DOWNTOWN_DAY[next - 1], DOWNTOWN_DAY[next]];
    if (!from || !to) return 0;
    const share = (hour - from[0]) / (to[0] - from[0]);
    return (from[1] + (to[1] - from[1]) * share) * (0.5 + 0.5 * parks);
}

function summary(rides: readonly RideLook[]) {
    const waits = rides.flatMap((ride) => ('minutes' in ride ? [ride.minutes] : []));
    const average = waits.reduce((total, wait) => total + wait, 0) / Math.max(waits.length, 1);
    const known = rides.filter(({ kind }) => kind !== 'unknown' && kind !== 'no-forecast');
    const open = known.filter((ride) => ride.kind !== 'closed');
    // With nothing known the park is taken to be open, so it is lit but has no invented crowd.
    const openShare = known.length === 0 ? 1 : open.length / known.length;
    const lamps = clamp(openShare * 1.5);
    const crowd = known.length === 0 ? 0 : lamps * clamp(0.35 + average / 45);
    return { average, openShare, crowd, lamps, known: known.length > 0 };
}

// How bright the lamps of the parks are, which go down as the rides close.
export const lampsAt = (snapshot: ParkSnapshot, now: number, at: number): number =>
    summary(rideLooks(snapshot, now, at)).lamps;

// Traffic changes much faster than waits do.
const TRAFFIC_STALE_MS = 1_200_000;

function trafficNow(snapshot: ParkSnapshot | undefined, now: number, at: number): Traffic {
    if (!snapshot?.traffic || at > now) return trafficAt(at);
    if (at - snapshot.end > TRAFFIC_STALE_MS) return trafficAt(at);
    const mph = sampleAt(snapshot, snapshot.traffic, at, at === now);
    return trafficAt(at, mph > 0 ? mph : undefined);
}

export function parkNow(
    snapshot: ParkSnapshot | undefined,
    now: number,
    at: number = now,
): ParkNow {
    const rides = snapshot ? rideLooks(snapshot, now, at) : [];
    const { average, openShare, crowd, lamps, known } = summary(rides);
    // The two parks often close hours apart.
    const crowdIn = (park: Park) => summary(rides.filter(({ id }) => PARKS.get(id) === park)).crowd;
    const crowds = { dl: crowdIn('dl'), dca: crowdIn('dca') };
    const downtown = known ? downtownCrowd(at, crowd) : 0;
    const { cloud, rain, wet } = weatherAt(snapshot?.weather ?? [], at);
    const traffic = trafficNow(snapshot, now, at);
    const parked = parkedAt(snapshot, at);
    const sky = { cloud, rain, wet };
    return { rides, average, openShare, crowd, crowds, downtown, lamps, ...sky, traffic, parked };
}

export function lookLabel(look: RideLook): string {
    if (look.kind === 'wait') return look.minutes === 0 ? 'walk on' : `${look.minutes} min`;
    if (look.kind === 'forecast') return `about ${Math.round(look.minutes / 5) * 5} min`;
    if (look.kind === 'no-forecast') return 'no forecast';
    return look.kind === 'unknown' ? '' : look.kind;
}
