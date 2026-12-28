import type { DayCrowd, ParkSnapshot } from '../shared/contract';

// Noon in London is the same calendar day in every zone that matters here.
const noon = (date: string): Date => new Date(`${date}T12:00:00Z`);
const inWords = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options });
    return (date: string) => format.format(noon(date));
};
export const dayName = inWords({ weekday: 'long', month: 'long', day: 'numeric' });
export const shortDay = inWords({ weekday: 'short', month: 'short', day: 'numeric' });
const monthDay = inWords({ month: 'short', day: 'numeric' });

export interface DayCell extends DayCrowd {
    // The number of the day, with its month where that is not plain.
    readonly label: string;
    readonly isToday: boolean;
}
export type Week = readonly (DayCell | undefined)[];

// Whole weeks from Sunday to Saturday, with nothing in the days that are over or unknown.
export function weeksOf(days: readonly DayCrowd[], today: string): readonly Week[] {
    const ahead = days.filter(({ date }) => date >= today);
    const [first, last] = [ahead[0], ahead.at(-1)];
    if (!first || !last) return [];
    const known = new Map(ahead.map((day) => [day.date, day]));
    const start = noon(first.date);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay());
    const weeks: (DayCell | undefined)[][] = [];
    for (const at = start; at <= noon(last.date); at.setUTCDate(at.getUTCDate() + 1)) {
        if (at.getUTCDay() === 0) weeks.push([]);
        const date = at.toISOString().slice(0, 10);
        const day = known.get(date);
        const isNamed = date === first.date || at.getUTCDate() === 1;
        const label = isNamed ? monthDay(date) : String(at.getUTCDate());
        weeks.at(-1)?.push(day && { ...day, label, isToday: date === today });
    }
    const end = weeks.at(-1);
    while (end && end.length < 7) end.push(undefined);
    return weeks;
}

const QUIETEST = 3;

// The days ahead that are quietest in both parks together, soonest first.
export function quietestDays(
    { dl, dca }: NonNullable<ParkSnapshot['crowds']>,
    today: string,
): readonly string[] {
    const other = new Map(dca.map(({ date, level }) => [date, level]));
    return dl
        .flatMap(({ date, level }) => {
            const its = other.get(date);
            return date > today && its !== undefined ? [{ date, total: level + its }] : [];
        })
        .sort((a, b) => a.total - b.total || a.date.localeCompare(b.date))
        .slice(0, QUIETEST)
        .map(({ date }) => date)
        .sort()
        .map(shortDay);
}
