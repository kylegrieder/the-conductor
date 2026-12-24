import {
    CLOSED,
    DOWN,
    NOT_OBSERVED,
    OPEN_NO_WAIT,
    type Park,
    type ParkSnapshot,
    type WeatherHour,
} from '../shared/contract';
import { RIDES } from '../shared/rides';
import { isWait, STALE_MS } from './ride-rows';

export type RideLook = { readonly id: string } & (
    | { readonly kind: 'wait'; readonly minutes: number }
    | { readonly kind: 'open' | 'down' | 'closed' | 'unknown' }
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

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function rideLook(id: string, sample: number): RideLook {
    if (isWait(sample)) return { id, kind: 'wait', minutes: sample };
    if (sample === DOWN) return { id, kind: 'down' };
    if (sample === CLOSED) return { id, kind: 'closed' };
    if (sample === OPEN_NO_WAIT) return { id, kind: 'open' };
    return { id, kind: 'unknown' };
}

function rideLooks(snapshot: ParkSnapshot, now: number): RideLook[] {
    const stale = now - snapshot.updatedAt > STALE_MS;
    return snapshot.rides
        .filter(({ id }) => PARKS.has(id))
        .map(({ id, series }) =>
            rideLook(id, stale ? NOT_OBSERVED : (series.at(-1) ?? NOT_OBSERVED)),
        );
}

function cloudAt(weather: readonly WeatherHour[], now: number): number {
    const distance = (hour: WeatherHour) => Math.abs(hour.at - now);
    const [nearest] = [...weather].sort((a, b) => distance(a) - distance(b));
    return nearest ? clamp(nearest.cloud / 100) : 0;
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
    const waits = rides.flatMap((ride) => (ride.kind === 'wait' ? [ride.minutes] : []));
    const average = waits.reduce((total, wait) => total + wait, 0) / Math.max(waits.length, 1);
    const known = rides.filter((ride) => ride.kind !== 'unknown');
    const open = known.filter((ride) => ride.kind !== 'closed');
    // With nothing known the park is taken to be open, so it is lit but has no invented crowd.
    const openShare = known.length === 0 ? 1 : open.length / known.length;
    const lamps = clamp(openShare * 1.5);
    const crowd = known.length === 0 ? 0 : lamps * clamp(0.35 + average / 45);
    return { average, openShare, crowd, lamps, known: known.length > 0 };
}

export function parkNow(snapshot: ParkSnapshot | undefined, now: number): ParkNow {
    const rides = snapshot ? rideLooks(snapshot, now) : [];
    const { average, openShare, crowd, lamps, known } = summary(rides);
    // The two parks often close hours apart.
    const crowdIn = (park: Park) => summary(rides.filter(({ id }) => PARKS.get(id) === park)).crowd;
    const crowds = { dl: crowdIn('dl'), dca: crowdIn('dca') };
    const downtown = known ? downtownCrowd(now, crowd) : 0;
    const cloud = cloudAt(snapshot?.weather ?? [], now);
    return { rides, average, openShare, crowd, crowds, downtown, lamps, cloud };
}

export function lookLabel(look: RideLook): string {
    if (look.kind === 'wait') return look.minutes === 0 ? 'walk on' : `${look.minutes} min`;
    return look.kind === 'open' || look.kind === 'down' ? look.kind : '';
}
