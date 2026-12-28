import type { ParkSnapshot } from '../../../shared/contract';
import { planDay, type DayPlan, type PlanRide } from '../../../shared/day-plan';
import type { RideData } from '../../../shared/ride-data';
import { parkNow } from '../../../shared/park-now';
import { calendarDay } from '../../../shared/ride-rows';
import type { Ride } from '../../../shared/rides';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// A wait that was just posted says more than the forecast about the next half hour.
const POSTED_HOLDS = 30 * MINUTE;

export type PlanDay = 'today' | 'tomorrow';
type Forecast = ReadonlyMap<number, number>;

const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
});

// By the calendar, because a day is not always 24 hours long.
export function dateOf(day: PlanDay, now: number): string {
    const today = calendarDay(now);
    if (day === 'today') return today;
    return new Date(Date.parse(`${today}T12:00:00Z`) + DAY).toISOString().slice(0, 10);
}

// Anaheim is seven or eight hours behind, and only one of those gives the time asked for.
export function momentOn(date: string, time: string): number | undefined {
    const asked = Date.parse(`${date}T${time}:00Z`);
    return [7, 8].map((hours) => asked + hours * HOUR).find((at) => clock.format(at) === time);
}

function forecastOf(
    { snapshot, rideData, now }: PlanSources,
    ride: string,
    day: PlanDay,
): Forecast {
    const date = dateOf(day, now);
    if (day === 'today') {
        const points = snapshot.forecast.find(({ id }) => id === ride)?.points ?? [];
        const today = points.filter(({ at }) => calendarDay(at) === date && at > now - HOUR);
        return new Map(today.map(({ at, wait }) => [at, wait]));
    }
    const hours = rideData?.records[ride]?.days.find((each) => each.date === date)?.hours ?? [];
    return new Map(
        hours.flatMap(({ hour, wait }) => {
            const at = momentOn(date, `${String(hour).padStart(2, '0')}:00`);
            return at === undefined ? [] : [[at, wait]];
        }),
    );
}

const roughly = (minutes: number) => Math.round(minutes / 5) * 5;

export interface PlanSources {
    readonly snapshot: ParkSnapshot;
    readonly rideData: RideData | undefined;
    readonly now: number;
}
export interface PlanWish {
    readonly rides: readonly Ride[];
    readonly day: PlanDay;
    readonly start?: string | undefined;
    readonly until?: string | undefined;
}

export const hasForecast = (sources: PlanSources, rides: readonly Ride[], day: PlanDay): boolean =>
    rides.some(({ id }) =>
        [...forecastOf(sources, id, day).keys()].some((at) => at + HOUR > sources.now + HOUR / 2),
    );

export function planFor(sources: PlanSources, wish: PlanWish): DayPlan | undefined {
    const { snapshot, now } = sources;
    const { day, rides } = wish;
    const looks = new Map(parkNow(snapshot, now, now).rides.map((look) => [look.id, look]));
    const forecasts = rides.map((ride) => ({ ride, hours: forecastOf(sources, ride.id, day) }));
    const opens = Math.min(...forecasts.flatMap(({ hours }) => [...hours.keys()]));
    if (!Number.isFinite(opens)) return undefined;
    const date = dateOf(day, now);
    const asked = wish.start === undefined ? opens : (momentOn(date, wish.start) ?? opens);
    const from = Math.max(asked, opens, now);
    const until = wish.until === undefined ? undefined : momentOn(date, wish.until);
    const known = forecasts.map(({ ride, hours }): PlanRide => {
        const { id, park, land } = ride;
        const look = looks.get(id);
        return {
            ...{ id, park, land },
            waitAt(at) {
                if (look?.kind === 'wait' && at - now < POSTED_HOLDS) return look.minutes;
                const hour = [...hours.keys()].find((start) => at >= start && at < start + HOUR);
                const wait = hour === undefined ? undefined : hours.get(hour);
                return wait === undefined ? undefined : roughly(wait);
            },
        };
    });
    return planDay(known, from, until);
}
