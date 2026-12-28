import type { DayHours, HourWait, Reliability, RideData } from '../shared/ride-data';
import { calendarDay, clockAt } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
// Return times move by the minute, so an old one would mislead.
const LANES_LAST_MS = 20 * MINUTE;
// With less of the day left than this, tomorrow is the more useful one to show.
const WORTH_SHOWING = 3;

const hourFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    hourCycle: 'h23',
});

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
    const tomorrow = hoursOn(calendarDay(now + DAY));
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

export function recordOf(data: RideData | undefined, id: string): RideRecordView | undefined {
    const park = RIDES.find((ride) => ride.id === id)?.park;
    const reliability = park && data?.reliability[park]?.rides[id];
    const { down = [], downTo } = data?.records[id] ?? {};
    if (!reliability && !downTo) return undefined;
    const last = Date.parse(`${downTo}T12:00:00Z`);
    const days = down.map((minutes, i) => ({
        date: new Date(last - (down.length - 1 - i) * DAY).toISOString().slice(0, 10),
        minutes,
    }));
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
