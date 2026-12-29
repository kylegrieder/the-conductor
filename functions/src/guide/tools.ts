import { z } from 'zod';

import {
    DOWN,
    NOT_OBSERVED,
    STEP_MS,
    type Park,
    type ParkSnapshot,
} from '../../../shared/contract';
import type { GuidePlan, SceneAction } from '../../../shared/guide';
import { parkNow, type RideLook } from '../../../shared/park-now';
import {
    calendarDay,
    clockAt,
    isWait,
    laterToday,
    parkDay,
    STALE_MS,
} from '../../../shared/ride-rows';
import type { RideData } from '../../../shared/ride-data';
import { RIDES, type Ride } from '../../../shared/rides';
import { hasForecast, planFor, type PlanDay, type WhyLeft } from './plan';
import type { References } from './references';

export interface ToolContext {
    readonly snapshot: ParkSnapshot;
    // Holds tomorrow's forecast, and may be missing.
    readonly rideData?: RideData | undefined;
    readonly now: number;
    readonly viewingAt: number;
    readonly references: References;
}

export interface ToolResult {
    readonly content: string;
    readonly failed?: boolean;
    readonly step?: { readonly tool: string; readonly detail: string };
    readonly scene?: SceneAction;
    readonly plan?: GuidePlan;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const LONGEST_ROUTE = 8;
const PARK_NAMES: Readonly<Record<Park, string>> = {
    dl: 'Disneyland Park',
    dca: 'Disney California Adventure',
};
const RIDES_BY_ID = new Map(RIDES.map((ride) => [ride.id, ride]));

class ToolFailure extends Error {}

const plain = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

function findRide(name: string): Ride {
    const wanted = plain(name);
    const exact = RIDES.find((ride) => plain(ride.name) === wanted);
    if (exact) return exact;
    const close = RIDES.filter(
        (ride) =>
            wanted && (plain(ride.name).includes(wanted) || wanted.includes(plain(ride.name))),
    );
    const [only] = close;
    if (only && close.length === 1) return only;
    const names = (close.length ? close : RIDES).map((ride) => ride.name).join('; ');
    throw new ToolFailure(`No single ride matches "${name}". Use one of: ${names}`);
}

const clock24 = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
});

const TIME = z
    .union([z.literal('viewing'), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)])
    .optional();
const DAYS = z.enum(['yesterday', 'today', 'tomorrow']).optional();
const WHEN = z.object({ time: TIME, day: DAYS });

function momentOf({ time, day = 'today' }: z.infer<typeof WHEN>, context: ToolContext): number {
    const { now, viewingAt, snapshot } = context;
    if (time === undefined) return now;
    if (time === 'viewing') return viewingAt;
    const shift = { yesterday: -DAY, today: 0, tomorrow: DAY }[day];
    const wantedDay = calendarDay(now + shift);
    const ends = snapshot.forecast.flatMap(({ points }) => laterToday(points, now));
    const last = Math.max(now, ...ends.map(({ at }) => at));
    const earliest = Math.max(now, snapshot.end) - DAY;
    const [hour, minute] = time.split(':').map(Number);
    const wanted = `${String(hour).padStart(2, '0')}:${String(Math.floor((minute ?? 0) / 5) * 5).padStart(2, '0')}`;
    for (let at = Math.ceil(earliest / STEP_MS) * STEP_MS; at <= last; at += STEP_MS) {
        if (clock24.format(at) === wanted && calendarDay(at) === wantedDay) return at;
    }
    throw new ToolFailure(
        `There is no data for ${time} ${day}. It covers ${clockAt(earliest)} yesterday to ${clockAt(last)} today.`,
    );
}

const roughly = (minutes: number) => Math.round(minutes / 5) * 5;

function lengthOf(ms: number): string {
    const minutes = Math.round(ms / 60_000);
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours && `${hours} hr`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ');
}

const LATE_MS = 15 * 60_000;

// Every figure that isn't from right now carries its own time, because Claude may not type one.
function timeWords(at: number, now: number): string {
    if (calendarDay(at) === calendarDay(now)) return ` at ${clockAt(at)}`;
    return ` at ${clockAt(at)} ${at < now ? 'yesterday' : 'tomorrow'}`;
}

const isStale = ({ snapshot, now }: ToolContext) => now - snapshot.updatedAt > STALE_MS;

function needFresh(context: ToolContext): void {
    if (isStale(context)) throw new ToolFailure('Live data is unavailable at the moment.');
}

function words(look: RideLook): string {
    switch (look.kind) {
        case 'wait':
            return `${look.minutes} min`;
        case 'forecast':
            return `forecast: about ${roughly(look.minutes)} min`;
        case 'open':
            return 'open, no wait posted';
        case 'no-forecast':
            return 'no forecast';
        case 'unknown':
            return 'no data';
        default:
            return look.kind;
    }
}

const minutesOf = (look: RideLook): number | undefined =>
    look.kind === 'wait'
        ? look.minutes
        : look.kind === 'forecast'
          ? roughly(look.minutes)
          : undefined;

function lookOf(context: ToolContext, at: number): ReadonlyMap<string, RideLook> {
    const { snapshot, now } = context;
    return new Map(parkNow(snapshot, now, at).rides.map((look) => [look.id, look]));
}

function getWaits(input: z.infer<typeof WHEN>, context: ToolContext): ToolResult {
    const { snapshot, now, references } = context;
    const at = momentOf(input, context);
    const late = at === now && now - snapshot.updatedAt > LATE_MS && !isStale(context);
    const from = late ? snapshot.updatedAt : at;
    const when = from === now ? '' : timeWords(from, now);
    const looks = lookOf(context, at);
    const rides = snapshot.rides.flatMap(({ id, series }) => {
        const ride = RIDES_BY_ID.get(id);
        const look = looks.get(id);
        if (!ride || !look) return [];
        const ref = references.add(`${ride.name} (${words(look)}${when})`, ride.name);
        const highest = isStale(context) ? -1 : Math.max(...series.filter(isWait), -1);
        const highText = `${ride.name} (24-hour high ${highest} min)`;
        const high = highest >= 0 && {
            high: highest,
            high_ref: references.add(highText, ride.name),
        };
        const { park, land, name } = ride;
        return [{ ref, ride: name, park, land, status: look.kind, wait: minutesOf(look), ...high }];
    });
    const detail =
        at > now
            ? `Checked the forecast for ${clockAt(at)}`
            : `Checked every wait${timeWords(from, now)}`;
    return {
        content: JSON.stringify({ time: timeWords(from, now).trim(), parks: PARK_NAMES, rides }),
        step: { tool: 'get_waits', detail },
    };
}

interface Breakdown {
    // When each reading found the ride down, five minutes apart.
    readonly seen: readonly number[];
    // Whether readings are missing, so it may have been down for longer.
    readonly unsure: boolean;
}

function breakdownsOf({ end }: ParkSnapshot, series: readonly number[]): readonly Breakdown[] {
    const found: Breakdown[] = [];
    let seen: number[] = [];
    let unsure = false;
    const finish = () => {
        if (seen.length > 0) found.push({ seen, unsure });
        seen = [];
        unsure = false;
    };
    series.forEach((sample, i) => {
        if (sample === DOWN) seen.push(end - (series.length - 1 - i) * STEP_MS);
        else if (sample === NOT_OBSERVED) unsure ||= seen.length > 0;
        else finish();
    });
    finish();
    return found;
}

const downFor = (steps: number, unsure: boolean): string =>
    `down ${unsure ? 'at least ' : ''}${lengthOf(steps * STEP_MS)}`;

function getHistory({ ride: name }: { ride: string }, context: ToolContext): ToolResult {
    const { snapshot, now, references } = context;
    needFresh(context);
    const ride = findRide(name);
    const series = snapshot.rides.find(({ id }) => id === ride.id)?.series ?? [];
    const hours = Array.from({ length: 25 }, (_, i) => now - (24 - i) * HOUR).map((at) => {
        const look = lookOf(context, at).get(ride.id) ?? { id: ride.id, kind: 'unknown' as const };
        const time = timeWords(at, now).trim();
        const ref = references.add(`${ride.name} (${words(look)} ${time})`, ride.name);
        return { time, status: look.kind, wait: minutesOf(look), ref };
    });
    const breakdowns = breakdownsOf(snapshot, series).map(({ seen, unsure }) => ({
        ref: references.add(
            `${downFor(seen.length, unsure)} from ${timeWords(seen[0] ?? now, now).slice(4)}`,
            'down for a while',
        ),
    }));
    return {
        content: JSON.stringify({ ride: ride.name, last_24_hours: hours, breakdowns }),
        step: { tool: 'get_ride_history', detail: `Read the last 24 hours of ${ride.name}` },
    };
}

function getBreakdowns(_input: unknown, context: ToolContext): ToolResult {
    needFresh(context);
    const { snapshot, now, references } = context;
    const list = (today: boolean) => {
        const isDay = (at: number) => (parkDay(at) === parkDay(now)) === today;
        return snapshot.rides
            .map(({ id, series }) => {
                const all = breakdownsOf(snapshot, series)
                    .map(({ seen, unsure }) => ({ steps: seen.filter(isDay).length, unsure }))
                    .filter(({ steps }) => steps > 0);
                const total = all.reduce((sum, { steps }) => sum + steps, 0);
                const unsure = all.some((down) => down.unsure);
                return { ride: RIDES_BY_ID.get(id), times: all.length, total, unsure };
            })
            .filter(({ times }) => times > 0)
            .sort((a, b) => b.total - a.total)
            .flatMap(({ ride, times, total, unsure }) => {
                if (!ride) return [];
                const text = `${ride.name} (${downFor(total, unsure)} ${today ? 'today' : 'yesterday'})`;
                return [{ ref: references.add(text, ride.name), times_down: times }];
            });
    };
    return {
        content: JSON.stringify({
            order: 'most downtime first',
            today: list(true),
            before_today: list(false),
        }),
        step: { tool: 'get_breakdowns', detail: 'Added up every breakdown today and yesterday' },
    };
}

function rideForecast(name: string, context: ToolContext): ToolResult {
    const { snapshot, now, references } = context;
    const ride = findRide(name);
    const points = snapshot.forecast.find(({ id }) => id === ride.id)?.points ?? [];
    const hours = laterToday(points, now).map(({ at, wait }) => {
        const text = `${ride.name} (forecast: about ${roughly(wait)} min at ${clockAt(at)})`;
        return { time: clockAt(at), forecast: roughly(wait), ref: references.add(text, ride.name) };
    });
    return {
        content: JSON.stringify({ ride: ride.name, rest_of_today: hours }),
        step: { tool: 'get_forecast', detail: `Read today's forecast for ${ride.name}` },
    };
}

function getForecast({ ride }: { ride?: string | undefined }, context: ToolContext): ToolResult {
    if (ride) return rideForecast(ride, context);
    const { snapshot, now, references } = context;
    const hours = new Map<number, number[]>();
    for (const { points } of snapshot.forecast) {
        for (const { at, wait } of laterToday(points, now)) {
            hours.set(at, [...(hours.get(at) ?? []), wait]);
        }
    }
    const ranked = [...hours]
        .map(([at, waits]) => ({ at, wait: waits.reduce((a, b) => a + b, 0) / waits.length }))
        .sort((a, b) => b.wait - a.wait)
        .map(({ at, wait }) => {
            const text = `${clockAt(at)} (forecast average: about ${roughly(wait)} min)`;
            return { time: clockAt(at), ref: references.add(text, 'an hour in the forecast') };
        });
    return {
        content: JSON.stringify({
            busiest: ranked[0] ?? 'none',
            quietest: ranked.at(-1) ?? 'none',
        }),
        step: { tool: 'get_forecast', detail: 'Compared the forecast for each hour left today' },
    };
}

function getShows(_input: unknown, { snapshot, now, references }: ToolContext): ToolResult {
    const days = [now - 24 * HOUR, now, now + 24 * HOUR].map(calendarDay);
    // Shows are kept for two days, but only these three days have a name.
    const near = snapshot.shows.filter(({ at }) => days.includes(calendarDay(at)));
    const shows = near.map(({ name, park, at, kind }) => ({
        ref: references.add(`${name}${timeWords(at, now)}`, name),
        show: name,
        park: PARK_NAMES[park],
        kind,
        day: calendarDay(at) === calendarDay(now) ? 'today' : 'another day',
        when: at > now ? 'still to come' : 'already started',
    }));
    return {
        content: JSON.stringify({ shows }),
        step: { tool: 'get_showtimes', detail: 'Looked up the shows' },
    };
}

function flyTo({ ride: name }: { ride: string }): ToolResult {
    const ride = findRide(name);
    return {
        content: `The view is flying to ${ride.name}.`,
        step: { tool: 'fly_to', detail: `Flew to ${ride.name}` },
        scene: { kind: 'fly', ride: ride.id },
    };
}

function setTime(input: z.infer<typeof WHEN>, context: ToolContext): ToolResult {
    const at = momentOf(input, context);
    return {
        content: `The park now shows ${clockAt(at)}${at > context.now ? ', from the forecast' : ''}.`,
        step: { tool: 'set_time', detail: `Moved the timeline to ${clockAt(at)}` },
        scene: { kind: 'time', at },
    };
}

function drawRoute({ rides: names }: { rides: string[] }, context: ToolContext): ToolResult {
    const rides = [...new Set(names.map(findRide))];
    if (rides.length < 2) throw new ToolFailure('A route needs at least two different rides.');
    const looks = lookOf(context, context.now);
    const waits = rides.map(({ id }) => {
        const look = looks.get(id);
        return look && minutesOf(look);
    });
    const known = waits.filter((wait) => wait !== undefined);
    const total = known.reduce((sum, wait) => sum + wait, 0);
    const ref =
        known.length === rides.length
            ? context.references.add(`${lengthOf(total * 60_000)} in total`, 'their total')
            : 'unknown, because not every ride posts a wait';
    return {
        content: JSON.stringify({ drawn: rides.map(({ name }) => name), waiting_now: ref }),
        step: { tool: 'draw_route', detail: `Drew a route through ${rides.length} rides` },
        scene: { kind: 'route', rides: rides.map(({ id }) => id) },
    };
}

const CLOCK = z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional();
const PLAN = z.object({
    rides: z.array(z.string().max(80)).min(2).max(LONGEST_ROUTE),
    day: z.enum(['today', 'tomorrow']).optional(),
    start: CLOCK,
    until: CLOCK,
});

const WHY_LEFT: Readonly<Record<WhyLeft, string>> = {
    down: 'down right now',
    closed: 'closed right now',
    'no forecast': 'nothing forecasts its waits',
    'no time': 'not enough time',
};

function planRides(input: z.infer<typeof PLAN>, context: ToolContext): ToolResult {
    const { snapshot, now, references } = context;
    needFresh(context);
    const rides = [...new Set(input.rides.map(findRide))];
    const sources = { snapshot, rideData: context.rideData, now };
    // In the small hours the park's day is still the one before, but a visitor may mean the coming one
    const isNight = calendarDay(now) !== parkDay(now);
    const hasToday = hasForecast(sources, rides, 'today');
    const asked = isNight && !hasToday ? undefined : input.day;
    const day: PlanDay = asked ?? (hasToday ? 'today' : 'tomorrow');
    const plan = planFor(sources, { ...input, rides, day });
    if (!plan?.stops.length) {
        const times = input.start || input.until ? ' between the times given' : '';
        throw new ToolFailure(`No ride has both a forecast and enough time ${day}${times}.`);
    }
    const nameOf = (id: string) => RIDES_BY_ID.get(id)?.name ?? '';
    const { end, left, from, troubles, whyLeft } = plan;
    const order = plan.stops.map(({ ride, at, wait }) => {
        const text = `${nameOf(ride)} (forecast: about ${wait} min${timeWords(at, now)})`;
        const trouble = troubles[ride] && { right_now: troubles[ride] };
        return { ref: references.add(text, nameOf(ride)), ...trouble };
    });
    const isLate = input.start !== undefined && day === 'today' && from === now;
    return {
        content: JSON.stringify({
            day,
            order,
            finishes_around: references.add(clockAt(end), 'the end of the plan'),
            left_out: left.map((id) => ({
                ride: nameOf(id),
                why: WHY_LEFT[whyLeft[id] ?? 'no time'],
            })),
            ...(isLate && { note: 'The start asked for has passed, so the plan begins now.' }),
            shown: 'The visitor now sees this whole plan as a list, and its route on the map.',
        }),
        step: { tool: 'plan_day', detail: `Tried every order of ${rides.length} rides for ${day}` },
        scene: { kind: 'route', rides: plan.stops.map(({ ride }) => ride) },
        plan: {
            ...{ day, end, left },
            stops: plan.stops.map((stop) => {
                const trouble = troubles[stop.ride];
                return trouble ? { ...stop, trouble } : stop;
            }),
        },
    };
}

function tool<T extends z.ZodType>(
    name: string,
    description: string,
    input: T,
    run: (input: z.infer<T>, context: ToolContext) => ToolResult,
) {
    return {
        name,
        description,
        schema: z.toJSONSchema(input),
        run(given: unknown, context: ToolContext): ToolResult {
            const parsed = input.safeParse(given);
            if (!parsed.success) throw new ToolFailure(z.prettifyError(parsed.error));
            return run(parsed.data, context);
        },
    };
}

const RIDE = z.object({ ride: z.string().max(80) });
const TIMES =
    'Leave time out for right now. Otherwise give Anaheim time as HH:MM on a 24-hour clock, or "viewing" for the moment on the visitor\'s timeline.';

export const TOOLS = [
    tool(
        'get_waits',
        `Every ride at one moment, with its wait or status and its highest wait in the last 24 hours. A future time gives forecasts. ${TIMES}`,
        WHEN,
        getWaits,
    ),
    tool(
        'get_ride_history',
        "One ride's last 24 hours, hour by hour, and its breakdowns.",
        RIDE,
        getHistory,
    ),
    tool(
        'get_breakdowns',
        'Rides that broke down today, and separately before today, within the last 24 hours.',
        z.object({}),
        getBreakdowns,
    ),
    tool(
        'get_forecast',
        "The rest of today's forecast for one ride, or the busiest and quietest hours left today when no ride is given.",
        z.object({ ride: z.string().max(80).optional() }),
        getForecast,
    ),
    tool('get_showtimes', 'Fireworks, parades and night shows.', z.object({}), getShows),
    tool(
        'fly_to',
        "Flies the visitor's 3D view to a ride. Use it when one ride is the subject of the answer.",
        RIDE,
        flyTo,
    ),
    tool('set_time', `Moves the visitor's 3D park to another moment. ${TIMES}`, WHEN, setTime),
    tool(
        'draw_route',
        'Draws a path between rides in the 3D park, in the order given, and adds up their waits right now.',
        z.object({ rides: z.array(z.string().max(80)).min(2).max(LONGEST_ROUTE) }),
        drawRoute,
    ),
    tool(
        'plan_day',
        'Finds the order of two to eight rides with the least waiting, from the forecast for today or tomorrow, with time to walk and ride. Shows the visitor the plan and draws its route. Leave day out for today, or tomorrow once today is over. Give start and until as HH:MM on a 24-hour clock only when the visitor says when they arrive or leave.',
        PLAN,
        planRides,
    ),
] as const;

export function runTool(name: string, input: unknown, context: ToolContext): ToolResult {
    const found = TOOLS.find((entry) => entry.name === name);
    if (!found) return { content: `There is no tool called ${name}.`, failed: true };
    try {
        return found.run(input, context);
    } catch (err) {
        if (err instanceof ToolFailure) return { content: err.message, failed: true };
        throw err;
    }
}
