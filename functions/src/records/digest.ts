import { DOWN, NOT_OBSERVED, OPEN_NO_WAIT, STEP_MS, type Park } from '../../../shared/contract';
import type { DaySummary, Longest, RecordBook, RideLog } from '../../../shared/record-book';
import { calendarDay, isWait } from '../../../shared/ride-rows';
import { RIDES } from '../../../shared/rides';
import { FeedError, type Reading } from '../feed/types';
import type { Span } from '../series';

const [MINUTE, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];
// A few rides post a wait before the gates open, and after they close.
const RIDES_WHEN_OPEN = 5;
// A park day runs until 4 am, and the history needs a while to be complete.
const SETTLED = 30 * HOUR;
const RETRY = HOUR;
// How many days back ThemeParks.wiki tells anyone of, key or no key.
export const REACH_WITHOUT_KEY = 6;
const PARKS: readonly Park[] = ['dl', 'dca'];

export interface RideDay {
    // The average posted wait in each hour of the day, or null where there was none.
    readonly hours: readonly (number | null)[];
    readonly average?: number;
    readonly longest?: Omit<Longest, 'ride'>;
    // Minutes out of order while its park was open.
    readonly down: number;
    readonly breakdowns: number;
}

export interface DayDigest extends DaySummary {
    readonly rides: Readonly<Record<string, RideDay>>;
}

const hourFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    hourCycle: 'h23',
});

const mean = (values: readonly number[]): number | undefined =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined;
const tenth = (value: number) => Math.round(value * 10) / 10;

// Four in the morning, when one park day ends and the next begins.
function startOf(date: string): number {
    const summer = Date.parse(`${date}T11:00:00Z`);
    return hourFormat.format(summer) === '04' ? summer : summer + HOUR;
}

export const daysFrom = (date: string, days: number) =>
    new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);

function valuesAt(
    times: readonly number[],
    readings: readonly Reading[],
    gaps: readonly Span[],
): number[] {
    const sorted = readings.toSorted((a, b) => a.at - b.at);
    let [next, value] = [0, NOT_OBSERVED];
    return times.map((time) => {
        for (let one = sorted[next]; one && one.at <= time; one = sorted[++next]) value = one.value;
        return gaps.some(({ from, to }) => time >= from && time < to) ? NOT_OBSERVED : value;
    });
}

// The first and last moments that a good part of the park was running.
function openSteps(rides: readonly (readonly number[])[], count: number) {
    const isOpen = Array.from(
        { length: count },
        (_, i) => rides.filter((values) => isWait(values[i] ?? NOT_OBSERVED)).length,
    ).map((running) => running >= RIDES_WHEN_OPEN);
    return { from: isOpen.indexOf(true), to: isOpen.lastIndexOf(true) };
}

// Samples miss a wait that came and went between them, so the postings themselves count too.
function longestOf(
    values: readonly number[],
    times: readonly number[],
    readings: readonly Reading[],
    gaps: readonly Span[],
): RideDay['longest'] {
    const [opens = 0, shuts = 0] = [times[0], times.at(-1)];
    const sampled = values.map((wait, i) => ({ wait, at: times[i] ?? opens }));
    const posted = readings
        .filter(({ at }) => at >= opens && at < shuts + STEP_MS)
        .filter(({ at }) => !gaps.some(({ from, to }) => at >= from && at < to))
        .map(({ value, at }) => ({ wait: value, at }));
    return [...sampled, ...posted]
        .filter(({ wait }) => isWait(wait))
        .sort((a, b) => b.wait - a.wait || a.at - b.at)[0];
}

function rideDay(
    values: readonly number[],
    hours: readonly number[],
    longest: RideDay['longest'],
): RideDay | undefined {
    if (!values.some((value) => value >= 0 || value === OPEN_NO_WAIT)) return undefined;
    const average = mean(values.filter(isWait));
    const starts = values.filter((value, i) => value === DOWN && values[i - 1] !== DOWN);
    return {
        hours: Array.from({ length: 24 }, (_, hour) => {
            const posted = mean(values.filter((value, i) => hours[i] === hour && isWait(value)));
            return posted === undefined ? null : Math.round(posted);
        }),
        ...(average !== undefined && { average: tenth(average) }),
        ...(longest && { longest }),
        down: (values.filter((value) => value === DOWN).length * STEP_MS) / MINUTE,
        breakdowns: starts.length,
    };
}

// Boils everything that was posted on one day down to what the record book needs.
export function digestDay(
    date: string,
    readings: readonly Reading[],
    gaps: Readonly<Record<Park, readonly Span[]>>,
    mayLackAPark = false,
): DayDigest {
    const [start, end] = [startOf(date), startOf(daysFrom(date, 1))];
    const times = Array.from({ length: (end - start) / STEP_MS }, (_, i) => start + i * STEP_MS);
    const hours = times.map((time) => Number(hourFormat.format(time)));
    const byRide = Map.groupBy(readings, ({ rideId }) => rideId);
    const parks = PARKS.map((park) => {
        const all = RIDES.filter((ride) => ride.park === park).map(({ id }) => ({
            id,
            values: valuesAt(times, byRide.get(id) ?? [], gaps[park]),
        }));
        const { from, to } = openSteps(
            all.map(({ values }) => values),
            times.length,
        );
        if (from < 0) return { rides: [], average: null };
        const within = <T>(list: readonly T[]) => list.slice(from, to + 1);
        const waits = all.flatMap(({ values }) => within(values).filter(isWait));
        const rides = all.flatMap(({ id, values }) => {
            const [seen, posted] = [within(values), byRide.get(id) ?? []];
            const longest = longestOf(seen, within(times), posted, gaps[park]);
            const ride = rideDay(seen, within(hours), longest);
            return ride ? [[id, ride] as const] : [];
        });
        return { rides, average: tenth(mean(waits) ?? 0) };
    });
    if (!mayLackAPark && parks.some(({ average }) => average === null)) {
        throw new FeedError(`Only one park is known on ${date}`);
    }
    const rides = parks.flatMap((park) => park.rides);
    const [longest] = rides
        .flatMap(([ride, day]) => (day.longest ? [{ ride, ...day.longest }] : []))
        .sort((a, b) => b.wait - a.wait || a.at - b.at);
    if (!longest) throw new FeedError(`No park was open on ${date}`);
    return {
        date,
        average: { dl: parks[0]?.average ?? null, dca: parks[1]?.average ?? null },
        longest,
        rides: Object.fromEntries(rides),
    };
}

function addTo(log: RideLog | undefined, { longest, down, breakdowns }: RideDay): RideLog {
    const held = log?.longest;
    const best = longest && longest.wait > (held?.wait ?? -1) ? longest : held;
    return {
        days: (log?.days ?? 0) + 1,
        ...(best && { longest: best }),
        downMinutes: (log?.downMinutes ?? 0) + down,
        breakdowns: (log?.breakdowns ?? 0) + breakdowns,
    };
}

export function addDay(book: RecordBook, { rides, ...day }: DayDigest): RecordBook {
    if (book.days.some(({ date }) => date === day.date)) return book;
    const logs = Object.entries(rides).map(([id, ride]) => [id, addTo(book.rides[id], ride)]);
    return {
        version: 1,
        days: [...book.days, day].sort((a, b) => a.date.localeCompare(b.date)),
        rides: { ...book.rides, ...Object.fromEntries(logs) },
    };
}

export type Tried = Readonly<Record<string, number>>;

const keylessEdge = (now: number) => daysFrom(calendarDay(now), -REACH_WITHOUT_KEY);

// A park that is still missing by now was most likely shut.
export const isLastChance = (date: string, now: number): boolean => date <= keylessEdge(now);

// The days that anyone may read come first, or a dead key would hold them up until they are gone.
export function dueDate(
    book: RecordBook,
    tried: Tried,
    now: number,
    reach: number,
): string | undefined {
    const latest = calendarDay(now - SETTLED);
    const held = new Set(book.days.map(({ date }) => date));
    const missing = Array.from({ length: reach + 1 }, (_, i) =>
        daysFrom(calendarDay(now), i - reach),
    ).filter((date) => {
        return date <= latest && !held.has(date) && now - (tried[date] ?? 0) >= RETRY;
    });
    return missing.find((date) => date >= keylessEdge(now)) ?? missing[0];
}
