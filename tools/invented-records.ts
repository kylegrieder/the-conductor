import { EMPTY_BOOK, type RecordBook } from '../shared/record-book';
import { calendarDay } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

import { addDay, type DayDigest } from '../functions/src/records/digest';

const DAY = 86_400_000;

export function inventedRecords(now: number, count = 45): RecordBook {
    const days = Array.from({ length: count }, (_, i): DayDigest => {
        const at = now - (count - i) * DAY;
        const busy = 24 + 9 * Math.sin(i / 4) + (i % 7 > 4 ? 8 : 0);
        const rides = RIDES.map(({ id }, ride) => {
            const wait = 5 * Math.round((busy * (1 + (ride % 9) / 3)) / 5);
            const breakdowns = (ride * 7 + i * 3) % 11 === 0 ? 1 + (ride % 2) : 0;
            const day = { hours: [], average: wait / 2, longest: { wait, at } };
            return [id, { ...day, down: breakdowns * 35, breakdowns }] as const;
        });
        const longest = rides
            .map(([ride, day]) => ({ ride, ...day.longest }))
            .reduce((a, b) => (b.wait > a.wait ? b : a));
        const average = { dl: busy, dca: busy * 0.9 };
        return { date: calendarDay(at), average, longest, rides: Object.fromEntries(rides) };
    });
    return days.reduce(addDay, EMPTY_BOOK);
}
