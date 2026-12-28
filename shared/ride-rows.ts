import {
    CLOSED,
    DOWN,
    NOT_OBSERVED,
    OPEN_NO_WAIT,
    type ForecastPoint,
    type Park,
    type ParkSnapshot,
} from './contract';
import { RIDES } from './rides';

export interface RideRow {
    readonly name: string;
    readonly park: string;
    readonly now: string;
    readonly high: string;
    readonly next: string;
}

const MINUTE = 60_000;
export const STALE_MS = 120 * MINUTE;
const PARK_NAMES: Readonly<Record<Park, string>> = {
    dl: 'Disneyland',
    dca: 'California Adventure',
};
const STATE_WORDS: Readonly<Record<number, string>> = {
    [DOWN]: 'Down',
    [CLOSED]: 'Closed',
    [OPEN_NO_WAIT]: 'Open',
    [NOT_OBSERVED]: 'No data',
};
const RIDES_BY_ID = new Map(RIDES.map((ride) => [ride.id, ride]));

const hourFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    hour12: true,
});
const dayFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

const clockFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: '2-digit',
});

export const clockAt = (at: number): string => clockFormat.format(at).toLowerCase();

function hourLabel(at: number): string {
    const parts = hourFormat.formatToParts(at);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((entry) => entry.type === type)?.value ?? '';
    return `${part('hour')} ${part('dayPeriod').toLowerCase()}`;
}

export function isWait(sample: unknown): sample is number {
    return typeof sample === 'number' && Number.isFinite(sample) && sample >= 0;
}

function nowText(sample: number | undefined): string {
    if (isWait(sample)) return sample === 0 ? 'Walk on' : `${sample} min`;
    return STATE_WORDS[sample ?? NOT_OBSERVED] ?? 'No data';
}

function highText(series: readonly number[]): string {
    const waits = series.filter(isWait);
    return waits.length === 0 ? '–' : `${Math.max(...waits)} min`;
}

// Written as 2026-12-28, as the feeds do, whatever order the browser puts the parts in.
export function calendarDay(at: number): string {
    const parts = dayFormat.formatToParts(at);
    const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? '';
    return `${part('year')}-${part('month')}-${part('day')}`;
}

// Late nights belong to the day before, so a park day runs from 4 am to 4 am.
export function parkDay(at: number): string {
    return calendarDay(at - 4 * 60 * MINUTE);
}

export function laterToday(points: readonly ForecastPoint[], now: number): ForecastPoint[] {
    const today = parkDay(now);
    return points.filter(
        (point) => point.at > now && isWait(point.wait) && parkDay(point.at) === today,
    );
}

function nextText(points: readonly ForecastPoint[], now: number): string {
    const [next] = laterToday(points, now).sort((a, b) => a.at - b.at);
    return next ? `${hourLabel(next.at)}: ${Math.round(next.wait)} min` : 'No forecast';
}

export function rideRows(snapshot: ParkSnapshot, now: number = snapshot.updatedAt): RideRow[] {
    const forecasts = new Map(snapshot.forecast.map((entry) => [entry.id, entry.points]));
    const ranked = snapshot.rides.flatMap(({ id, series }) => {
        const ride = RIDES_BY_ID.get(id);
        if (!ride) return [];
        const current = now - snapshot.updatedAt > STALE_MS ? NOT_OBSERVED : series.at(-1);
        const row: RideRow = {
            name: ride.name,
            park: PARK_NAMES[ride.park],
            now: nowText(current),
            high: highText(series),
            next: nextText(forecasts.get(id) ?? [], now),
        };
        return [{ row, rank: isWait(current) ? current : -1 }];
    });
    return ranked
        .sort((a, b) => b.rank - a.rank || a.row.name.localeCompare(b.row.name, 'en'))
        .map(({ row }) => row);
}

export const isCurrent = (updatedAt: number, now: number): boolean =>
    now - updatedAt <= 15 * MINUTE;

export function freshness(updatedAt: number, now: number): string {
    const age = Math.max(now - updatedAt, 0);
    const minutes = Math.floor(age / MINUTE);
    if (age < MINUTE) return 'Updated just now';
    if (isCurrent(updatedAt, now)) return `Updated ${minutes} min ago`;
    if (age <= STALE_MS) return `Data from ${minutes} min ago`;
    return 'Live data is unavailable';
}

export function busiestHour(
    snapshot: ParkSnapshot,
    now: number = snapshot.updatedAt,
): string | null {
    const hours = new Map<number, { total: number; count: number }>();
    for (const { id, points } of snapshot.forecast) {
        if (!RIDES_BY_ID.has(id)) continue;
        for (const { at, wait } of laterToday(points, now)) {
            const hour = hours.get(at) ?? { total: 0, count: 0 };
            hours.set(at, { total: hour.total + wait, count: hour.count + 1 });
        }
    }
    const [busiest] = [...hours]
        .map(([at, { total, count }]) => ({ at, average: total / count }))
        .sort((a, b) => b.average - a.average || a.at - b.at);
    return busiest ? `Busiest hour left today: ${hourLabel(busiest.at)}` : null;
}
