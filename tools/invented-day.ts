import {
    CLOSED,
    DOWN,
    OPEN_NO_WAIT,
    SAMPLES,
    STEP_MS,
    type DayCrowd,
    type ForecastPoint,
    type ParkSnapshot,
    type WeatherHour,
    type Show,
} from '../shared/contract';
import { calendarDay } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';

const HOUR = 3_600_000;
const OPENING_HOUR = 8;
const FORECAST_HOURS = 12;
const FIREWORKS_HOUR = 21;

const hourFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    hourCycle: 'h23',
});

const parkHour = (at: number) => Number(hourFormat.format(at));

// A few rides are always in each unusual state, so every look can be seen at any open hour.
const UNUSUAL = [CLOSED, DOWN, 0, OPEN_NO_WAIT];
const RIDES_PER_GROUP = 14;

function sample(ride: number, hour: number): number {
    if (hour < OPENING_HOUR) return CLOSED;
    const unusual = UNUSUAL[ride % RIDES_PER_GROUP];
    if (unusual !== undefined) return unusual;
    const busiest = 15 + ((ride * 17) % 56);
    const share = 0.45 + 0.55 * Math.sin((Math.PI * (hour - OPENING_HOUR)) / 16);
    return Math.max(5, Math.round((busiest * share) / 5) * 5);
}

function forecast(ride: number, now: number): ForecastPoint[] {
    const nextHour = Math.floor(now / HOUR) + 1;
    return Array.from({ length: FORECAST_HOURS }, (_, i) => {
        const at = (nextHour + i) * HOUR;
        return { at, wait: sample(ride, parkHour(at)) };
    }).filter((point) => point.wait > 0);
}

function weather(now: number): WeatherHour[] {
    const first = Math.floor(now / HOUR) - 24;
    return Array.from({ length: 49 }, (_, i) => ({
        at: (first + i) * HOUR,
        tempF: 65,
        cloud: Math.round(40 + 35 * Math.sin((first + i) / 5)),
        rainMm: 0,
    }));
}

// Slow at the evening rush, like the real road.
const mph = (hour: number) => (hour >= 15 && hour < 19 ? 24 : 58);

const SHOWS = [
    { name: 'A Christmas Fantasy Parade', park: 'dl', kind: 'parade', times: [15.25, 17.5] },
    { name: '¡Viva Navidad!', park: 'dca', kind: 'parade', times: [14.5, 15.5, 17.25, 18.5] },
    { name: 'World of Color', park: 'dca', kind: 'show', times: [21, 22.5] },
] as const;
function timedShows(now: number): Show[] {
    const midnight = Math.floor(now / HOUR) * HOUR - parkHour(now) * HOUR;
    return [-24, 0, 24].flatMap((day) =>
        SHOWS.flatMap(({ name, park, kind, times }) =>
            times.map((at) => ({ name, park, at: midnight + (day + at) * HOUR, kind })),
        ),
    );
}

function inventedCrowds(now: number, shift: number): DayCrowd[] {
    return Array.from({ length: 30 }, (_, i) => {
        const level = 1 + ((i * 7 + shift) % 10);
        const [low, high] = [Math.max(level - 1, 1), Math.min(level + 1, 10)];
        return { date: calendarDay(now + (i - 1) * 24 * HOUR), level, low, high };
    });
}

export function inventedDay(now: number): ParkSnapshot {
    const end = Math.floor(now / STEP_MS) * STEP_MS;
    const hours = Array.from({ length: SAMPLES }, (_, i) =>
        parkHour(end - (SAMPLES - 1 - i) * STEP_MS),
    );
    return {
        version: 1,
        end,
        stepMs: STEP_MS,
        updatedAt: now,
        rides: RIDES.map(({ id }, ride) => ({ id, series: hours.map((h) => sample(ride, h)) })),
        shows: Array.from({ length: 49 }, (_, i) => (Math.floor(now / HOUR) - 24 + i) * HOUR)
            .filter((at) => parkHour(at) === FIREWORKS_HOUR)
            .map((at): Show => ({ name: 'Invented fireworks', park: 'dl', at, kind: 'fireworks' }))
            .concat(timedShows(now)),
        weather: weather(now),
        traffic: hours.map(mph),
        crowds: { dl: inventedCrowds(now, 0), dca: inventedCrowds(now, 2) },
        sources: { dl: 'parky', dca: 'parky' },
        forecast: RIDES.map(({ id }, ride) => ({ id, points: forecast(ride, now) })),
    };
}
