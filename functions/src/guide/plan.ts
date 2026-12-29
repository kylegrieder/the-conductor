import type { ParkSnapshot } from '../../../shared/contract';
import { planDay, type DayPlan, type PlanRide } from '../../../shared/day-plan';
import type { RideData } from '../../../shared/ride-data';
import { parkNow, type RideLook } from '../../../shared/park-now';
import { parkDay } from '../../../shared/ride-rows';
import { RIDES, type Ride } from '../../../shared/rides';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// A wait that was just posted says more than the forecast about the next half hour.
const POSTED_HOLDS = 30 * MINUTE;
const POSTED_LATE = 15 * MINUTE;

export type PlanDay = 'today' | 'tomorrow';
type Forecast = ReadonlyMap<number, number>;

const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
});

// By the calendar, because a day is not always 24 hours long.
const dayAfter = (date: string) =>
    new Date(Date.parse(`${date}T12:00:00Z`) + DAY).toISOString().slice(0, 10);

// Late nights belong to the day before.
export function dateOf(day: PlanDay, now: number): string {
    const today = parkDay(now);
    return day === 'today' ? today : dayAfter(today);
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
        const today = points.filter(({ at }) => parkDay(at) === date && at > now - HOUR);
        return new Map(today.map(({ at, wait }) => [at, wait]));
    }
    const hours = rideData?.records[ride]?.days.find((each) => each.date === date)?.hours ?? [];
    return new Map(
        hours.flatMap(({ hour, wait }) => {
            // The forecasts call the midnight that ends a day its hour 24
            const on = hour < 24 ? date : dayAfter(date);
            const at = momentOn(on, `${String(hour % 24).padStart(2, '0')}:00`);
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

export type Trouble = 'down' | 'closed';
export type WhyLeft = Trouble | 'no forecast' | 'no time';
export type FoundPlan = DayPlan & {
    readonly from: number;
    // Rides in the plan that are not running at the moment, though they are expected to.
    readonly troubles: Readonly<Record<string, Trouble>>;
    readonly whyLeft: Readonly<Record<string, WhyLeft>>;
};

// Up to this hour a time belongs to the night before it.
const NIGHT_ENDS = '04:00';

function timeIn(date: string, time: string | undefined): number | undefined {
    if (time === undefined) return undefined;
    const at = momentOn(date, time);
    return at !== undefined && time < NIGHT_ENDS ? at + DAY : at;
}

function troubleOf(look: RideLook | undefined, parkIsOpen: boolean): Trouble | undefined {
    if (look?.kind === 'down') return 'down';
    return look?.kind === 'closed' && parkIsOpen ? 'closed' : undefined;
}

function rideFor(
    { id, park, land }: Ride,
    hours: Forecast,
    look: RideLook | undefined,
    { snapshot, now }: PlanSources,
): PlanRide {
    const starts = [...hours.keys()].sort((a, b) => a - b);
    const first = starts[0] ?? NaN;
    const runsNow = look?.kind === 'wait' || look?.kind === 'open' || look?.kind === 'down';
    // The live forecast starts at the next full hour, and that one speaks for the minutes until then.
    const covered = runsNow && first - now <= HOUR;
    const isFresh = now - snapshot.updatedAt < POSTED_LATE;
    return {
        ...{ id, park, land },
        waitAt(at) {
            if (!Number.isFinite(first)) return undefined;
            if (look?.kind === 'wait' && isFresh && at - now < POSTED_HOLDS) return look.minutes;
            const hour = starts.find((start) => at >= start && at < start + HOUR);
            const wait = hours.get(hour ?? (covered && at < first ? first : NaN));
            return wait === undefined ? undefined : roughly(wait);
        },
        nextAt: (at) => starts.find((start) => start > at),
    };
}

export function planFor(sources: PlanSources, wish: PlanWish): FoundPlan | undefined {
    const { snapshot, now } = sources;
    const { day, rides } = wish;
    const isToday = day === 'today';
    const looks = isToday ? parkNow(snapshot, now, now).rides : [];
    const lookOf = (id: string) => looks.find((look) => look.id === id);
    const forecasts = rides.map((ride) => ({ ride, hours: forecastOf(sources, ride.id, day) }));
    const opens = Math.min(...forecasts.flatMap(({ hours }) => [...hours.keys()]));
    if (!Number.isFinite(opens)) return undefined;
    const date = dateOf(day, now);
    const asked = timeIn(date, wish.start);
    const from = isToday ? Math.max(asked ?? now, now) : (asked ?? opens);
    const known = forecasts.map(({ ride, hours }) =>
        rideFor(ride, hours, lookOf(ride.id), sources),
    );
    const plan = planDay(known, from, timeIn(date, wish.until));
    const openParks = new Set(
        looks.flatMap(({ id, kind }) =>
            kind === 'wait' ? (RIDES.find((ride) => ride.id === id)?.park ?? []) : [],
        ),
    );
    const troubleAt = (id: string) => {
        const park = rides.find((ride) => ride.id === id)?.park;
        return troubleOf(lookOf(id), park !== undefined && openParks.has(park));
    };
    const troubles = plan.stops.flatMap(({ ride: id }) => {
        const trouble = troubleAt(id);
        return trouble ? [[id, trouble] as const] : [];
    });
    const whyLeft = plan.left.map((id) => {
        const forecast = forecasts.find(({ ride }) => ride.id === id)?.hours.size;
        return [id, forecast ? 'no time' : (troubleAt(id) ?? 'no forecast')] as const;
    });
    return {
        ...plan,
        from,
        troubles: Object.fromEntries(troubles),
        whyLeft: Object.fromEntries(whyLeft),
    };
}
