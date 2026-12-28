import type { WeatherHour } from './contract';

export interface Weather {
    // From 0 for a clear sky to 1 for a covered one.
    readonly cloud: number;
    // How hard it is raining, from 0 for dry to 1 for a downpour.
    readonly rain: number;
    // How wet the ground is, which lasts longer than the rain does.
    readonly wet: number;
    readonly mm: number;
}

const HOUR_MS = 3_600_000;
// Millimetres in an hour, below which nobody would open an umbrella.
const TRACE = 0.1;
const DOWNPOUR = 10;
const DRYING_MS = 2 * HOUR_MS;
const DRYING_STEPS = 8;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const nearest = (hours: readonly WeatherHour[], at: number): WeatherHour | undefined =>
    hours.reduce<WeatherHour | undefined>(
        (best, hour) => (!best || Math.abs(hour.at - at) < Math.abs(best.at - at) ? hour : best),
        undefined,
    );

// Straight lines from hour to hour, where the hours are no further apart than that.
function between(
    hours: readonly WeatherHour[],
    at: number,
    value: (hour: WeatherHour) => number,
): number | undefined {
    const from = hours.find((hour) => hour.at <= at && at < hour.at + HOUR_MS);
    const to = hours.find((hour) => hour.at > at && hour.at <= at + HOUR_MS);
    if (!from || !to) return undefined;
    const share = (at - from.at) / (to.at - from.at);
    return value(from) + (value(to) - value(from)) * share;
}

// Each total is of the hour before it, so it is taken to fall around the middle of that hour.
function rainfall(hours: readonly WeatherHour[], at: number): number {
    const middle = at + HOUR_MS / 2;
    const last = hours.find((hour) => hour.at >= at && hour.at < at + HOUR_MS);
    return between(hours, middle, ({ rainMm }) => rainMm) ?? last?.rainMm ?? 0;
}

const hardness = (mm: number) => (mm < TRACE ? 0 : clamp(0.1 + 0.9 * Math.sqrt(mm / DOWNPOUR)));

function wetness(hours: readonly WeatherHour[], at: number): number {
    const steps = Array.from({ length: DRYING_STEPS }, (_, i) => i / DRYING_STEPS);
    const left = steps.map(
        (ago) => hardness(rainfall(hours, at - ago * DRYING_MS)) * 1.8 * (1 - ago),
    );
    return clamp(Math.max(...left));
}

export function weatherAt(hours: readonly WeatherHour[], at: number): Weather {
    const cloud = between(hours, at, (hour) => hour.cloud) ?? nearest(hours, at)?.cloud ?? 0;
    const mm = rainfall(hours, at);
    return { cloud: clamp(cloud / 100), rain: hardness(mm), wet: wetness(hours, at), mm };
}

function sky({ cloud, mm }: Weather): string {
    if (mm >= 7.6) return 'heavy rain';
    if (mm >= 2.5) return 'rain';
    if (mm >= TRACE) return 'light rain';
    if (cloud >= 0.7) return 'cloudy';
    return cloud >= 0.25 ? 'partly cloudy' : 'clear';
}

export function weatherText(hours: readonly WeatherHour[], at: number): string {
    const hour = nearest(hours, at);
    if (!hour || Math.abs(hour.at - at) > HOUR_MS) return '';
    return `${Math.round(hour.tempF)}°F, ${sky(weatherAt(hours, at))}`;
}
