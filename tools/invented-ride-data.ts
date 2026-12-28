import type { RideData } from '../shared/ride-data';
import { calendarDay } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export function inventedRideData(now: number): RideData {
    const hoursOf = (ride: number, day: number) =>
        Array.from({ length: 16 }, (_, i) => ({
            hour: 8 + i,
            wait:
                10 +
                Math.round((20 + ((ride * 7) % 40)) * Math.sin((Math.PI * (i + 1 + day)) / 18)),
        }));
    const records = RIDES.map(({ id }, ride) => {
        const days = [0, 1].map((day) => ({
            date: calendarDay(now + day * DAY),
            hours: hoursOf(ride, day),
        }));
        const down = Array.from({ length: 30 }, (_, i) =>
            (i * 5 + ride) % 4 === 0 ? 10 + ((i * 37 + ride * 11) % 140) : 0,
        );
        return [id, { at: now, days, down, downTo: calendarDay(now) }] as const;
    });
    const lanes = RIDES.flatMap(({ id }, ride) => {
        if (ride % 3 === 0) return [];
        const isGone = ride % 5 === 0;
        const single = ride % 7 === 0;
        return [
            [
                id,
                {
                    kind: single ? ('single' as const) : ('multi' as const),
                    ...(!isGone && { returnAt: now + 2 * HOUR }),
                    ...(single && { price: 25 }),
                },
            ] as const,
        ];
    });
    const reliability = RIDES.map(({ id }, ride) => {
        const [upPercent, perDay, minutesEach] = [99 - (ride % 12), 0.3 + (ride % 6) / 4, 38];
        return [id, { upPercent, perDay, minutesEach }] as const;
    });
    const parkLanes = { at: now, multiPassPrice: 35, rides: Object.fromEntries(lanes) };
    const parkRecord = { at: now, rides: Object.fromEntries(reliability) };
    return {
        version: 1,
        records: Object.fromEntries(records),
        lanes: { dl: parkLanes, dca: parkLanes },
        reliability: { dl: parkRecord, dca: parkRecord },
    };
}
