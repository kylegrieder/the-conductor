export type Season = 'winter' | 'halloween' | 'lunar';

export interface Dress {
    readonly season: Season | undefined;
    // These two rides are dressed for longer than the parks round them.
    readonly mansion: boolean;
    readonly smallWorld: boolean;
}

const DAY_MS = 86_400_000;
const FRIDAY = 5;
const dayNumber = (year: number, month: number, day: number): number =>
    Date.UTC(year, month - 1, day) / DAY_MS;

const anaheimDay = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
});
function dayIn(ms: number): { readonly year: number; readonly today: number } {
    const parts = anaheimDay.formatToParts(ms);
    const part = (name: string) => Number(parts.find(({ type }) => type === name)?.value);
    const year = part('year');
    return { year, today: dayNumber(year, part('month'), part('day')) };
}

// Both seasons have opened on the Friday of the same week each year since 2024.
function fridayFrom(year: number, month: number, day: number): number {
    const first = dayNumber(year, month, day);
    const weekday = new Date(first * DAY_MS).getUTCDay();
    return first + ((FRIDAY - weekday + 7) % 7);
}

// Announced last days that were not January 6, by the year that the holidays began.
const LAST_DAYS: Readonly<Record<number, number>> = { 2025: 7 };

// Disney has opened this festival on a Friday and run it for a month since 2025.
const FESTIVAL_DAYS = 30;

interface Year {
    readonly lunar: readonly [first: number, last: number];
    readonly halloween: readonly [first: number, last: number];
    readonly winter: readonly [first: number, last: number];
}
const seasonsOf = (year: number): Year => ({
    lunar: [fridayFrom(year, 1, 17), fridayFrom(year, 1, 17) + FESTIVAL_DAYS],
    halloween: [fridayFrom(year, 8, 18), dayNumber(year, 10, 31)],
    winter: [fridayFrom(year, 11, 10), dayNumber(year + 1, 1, LAST_DAYS[year] ?? 6)],
});

const SMALL_WORLD_STAYS = 18;
const sundayAfter = (day: number): number => {
    const weekday = new Date(day * DAY_MS).getUTCDay();
    return day + ((7 - weekday) % 7 || 7);
};

// What the resort wears on the day that a moment falls on in Anaheim.
export function dressAt(ms: number): Dress {
    const { year, today } = dayIn(ms);
    const within = (first: number, last: number) => today >= first && today <= last;
    // January still belongs to the holidays that began the year before
    const years = [seasonsOf(year - 1), seasonsOf(year)];
    const some = (test: (dates: Year) => boolean) => years.some(test);
    const winter = some((dates) => within(...dates.winter));
    const lunar = some((dates) => within(...dates.lunar));
    const halloween = some((dates) => within(...dates.halloween));
    return {
        season: winter ? 'winter' : halloween ? 'halloween' : lunar ? 'lunar' : undefined,
        mansion: some((dates) => within(dates.halloween[0], sundayAfter(dates.winter[1]))),
        smallWorld: some((dates) => within(dates.winter[0], dates.winter[1] + SMALL_WORLD_STAYS)),
    };
}
