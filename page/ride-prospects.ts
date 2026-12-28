import type { DayHours, HourWait, Reliability, RideData } from '../shared/ride-data';
import { calendarDay, clockAt } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
// Return times move by the minute, so an old one would mislead.
const LANES_LAST_MS = 20 * MINUTE;
const RECORDS_LAST_DAYS = 3;
// With less of the day left than this, tomorrow is the more useful one to show.
const WORTH_SHOWING = 3;

const hourFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    hourCycle: 'h23',
});

// By the calendar, because a day is not always 24 hours long.
function dayAfter(date: string, days = 1): string {
    return new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

export function hourName(hour: number): string {
    return `${hour % 12 || 12} ${hour % 24 < 12 ? 'am' : 'pm'}`;
}

export interface Outlook {
    readonly day: 'today' | 'tomorrow';
    readonly hours: readonly HourWait[];
    readonly best: HourWait;
    readonly worst: HourWait;
    // The best of tomorrow as well, while today is the one drawn.
    readonly next?: HourWait;
}

function quietest(hours: readonly HourWait[]): HourWait | undefined {
    return hours.reduce<HourWait | undefined>(
        (best, hour) => (best && best.wait <= hour.wait ? best : hour),
        undefined,
    );
}

function busiest(hours: readonly HourWait[]): HourWait | undefined {
    return hours.reduce<HourWait | undefined>(
        (worst, hour) => (worst && worst.wait >= hour.wait ? worst : hour),
        undefined,
    );
}

export function outlookOf(
    data: RideData | undefined,
    id: string,
    now: number,
): Outlook | undefined {
    const days = data?.records[id]?.days ?? [];
    const hoursOn = (date: string) =>
        days.findLast((day: DayHours) => day.date === date)?.hours ?? [];
    const thisHour = Number(hourFormat.format(now));
    const left = hoursOn(calendarDay(now)).filter(({ hour }) => hour >= thisHour);
    const tomorrow = hoursOn(dayAfter(calendarDay(now)));
    const isToday = left.length >= WORTH_SHOWING || tomorrow.length === 0;
    const hours = isToday ? left : tomorrow;
    const [best, worst, next] = [quietest(hours), busiest(hours), quietest(tomorrow)];
    if (!best || !worst) return undefined;
    return {
        day: isToday ? 'today' : 'tomorrow',
        hours,
        best,
        worst,
        ...(isToday && next && { next }),
    };
}

export interface RideRecordView {
    readonly reliability?: Reliability;
    readonly days: readonly { readonly date: string; readonly minutes: number }[];
}

// Today is left out, because it is not over and was last counted up to four hours ago.
export function recordOf(
    data: RideData | undefined,
    id: string,
    now: number,
): RideRecordView | undefined {
    const park = RIDES.find((ride) => ride.id === id)?.park;
    const known = park && data?.reliability[park];
    const reliability = known && now - known.at < DAY ? known.rides[id] : undefined;
    const { down = [], downTo } = data?.records[id] ?? {};
    const today = calendarDay(now);
    const isRecent = downTo !== undefined && downTo > dayAfter(today, -RECORDS_LAST_DAYS);
    const days = isRecent
        ? down
              .map((minutes, i) => ({ date: dayAfter(downTo, i + 1 - down.length), minutes }))
              .filter(({ date }) => date < today && date < downTo)
        : [];
    if (!reliability && days.length === 0) return undefined;
    return { ...(reliability && { reliability }), days };
}

export function laneRow(
    data: RideData | undefined,
    id: string,
    now: number,
): readonly (readonly [string, string])[] {
    const park = RIDES.find((ride) => ride.id === id)?.park;
    const lanes = park && data?.lanes[park];
    const lane = lanes?.rides[id];
    if (!lanes || !lane || now - lanes.at > LANES_LAST_MS) return [];
    const price = lane.kind === 'single' ? lane.price : lanes.multiPassPrice;
    const cost = price === undefined ? '' : ` $${price}`;
    const when =
        lane.returnAt === undefined ? 'Gone for today' : `Return at ${clockAt(lane.returnAt)}`;
    return [
        ['Lightning Lane now', when],
        [
            lane.kind === 'single' ? 'Sold alone, as a Single Pass' : 'Part of Multi Pass',
            cost.trim(),
        ],
    ].filter((row): row is [string, string] => row[1] !== '');
}
