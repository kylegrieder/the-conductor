import type { Park } from '../shared/contract';
import type { DaySummary, RecordBook } from '../shared/record-book';
import { calendarDay } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

const TOP = 10;
const MOST_STOPPED = 5;
// Any more bars than this would be too thin to tell apart on a phone.
export const DAYS_DRAWN = 60;

const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});
export const dayInYear = (date: string): string => format.format(new Date(`${date}T12:00:00Z`));

export interface LongestRow {
    readonly name: string;
    readonly wait: number;
    readonly day: string;
}

export function longestWaits(book: RecordBook): readonly LongestRow[] {
    return RIDES.flatMap(({ id, name }) => {
        const longest = book.rides[id]?.longest;
        return longest ? [{ name, wait: longest.wait, at: longest.at }] : [];
    })
        .sort((a, b) => b.wait - a.wait || a.at - b.at)
        .slice(0, TOP)
        .map(({ name, wait, at }) => ({ name, wait, day: dayInYear(calendarDay(at)) }));
}

export interface StoppedRow {
    readonly name: string;
    readonly text: string;
}

export function mostStopped(book: RecordBook): readonly StoppedRow[] {
    return RIDES.flatMap(({ id, name }) => {
        const log = book.rides[id];
        return log && log.breakdowns > 0 ? [{ name, log }] : [];
    })
        .sort(
            (a, b) =>
                b.log.breakdowns / b.log.days - a.log.breakdowns / a.log.days ||
                b.log.downMinutes - a.log.downMinutes,
        )
        .slice(0, MOST_STOPPED)
        .map(({ name, log: { breakdowns, days, downMinutes } }) => {
            const [times, over] = [
                breakdowns === 1 ? 'time' : 'times',
                days === 1 ? 'day' : 'days',
            ];
            const each = Math.round(downMinutes / breakdowns);
            return {
                name,
                text: `${breakdowns} ${times} in ${days} ${over}, about ${each} min each`,
            };
        });
}

export interface Bar {
    readonly day: string;
    readonly average: number;
    // Its height, as a share of the tallest bar of either park.
    readonly share: number;
}

const averageOf = (day: DaySummary, park: Park) => day.average[park] ?? undefined;

export function barsFor(days: readonly DaySummary[], park: Park): readonly Bar[] {
    const drawn = days.slice(-DAYS_DRAWN);
    // One scale for both parks, so that their bars can be compared.
    const tallest = Math.max(
        1,
        ...drawn.flatMap(({ average }) => [average.dl ?? 0, average.dca ?? 0]),
    );
    return drawn.flatMap((day) => {
        const average = averageOf(day, park);
        if (average === undefined) return [];
        return [{ day: dayInYear(day.date), average, share: average / tallest }];
    });
}

export interface Extremes {
    readonly busiest: Omit<Bar, 'share'>;
    readonly quietest: Omit<Bar, 'share'>;
}

// Nothing is the busiest of a single day.
export function extremesOf(days: readonly DaySummary[], park: Park): Extremes | undefined {
    const known = days
        .flatMap((day) => {
            const average = averageOf(day, park);
            return average === undefined ? [] : [{ day: dayInYear(day.date), average }];
        })
        .sort((a, b) => b.average - a.average);
    const [busiest, quietest] = [known[0], known.at(-1)];
    return busiest && quietest && known.length > 1 ? { busiest, quietest } : undefined;
}
