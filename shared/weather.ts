import type { WeatherHour } from './contract';

export interface Weather {
    // From 0 for a clear sky to 1 for a covered one.
    readonly cloud: number;
    // How hard it is raining, from 0 for dry to 1 for a downpour.
    readonly rain: number;
    // How wet the ground is, which lasts longer than the rain does.
    readonly wet: number;
}

const HOUR_MS = 3_600_000;
// Millimetres in an hour, below which nobody would open an umbrella.
const TRACE = 0.1;
const DOWNPOUR = 10;
// How long a shower takes to reach its full strength.
const SHOWER_EDGE_MS = HOUR_MS / 6;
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

// Each hour's rain is the total for the hour before it.
const hourOf = (hours: readonly WeatherHour[], at: number): WeatherHour | undefined =>
    hours.find((hour) => hour.at >= at && hour.at < at + HOUR_MS);

const hardness = (mm: number) => clamp(Math.sqrt(mm / DOWNPOUR));

// It rains only inside the hours that measured some, and comes and goes at their dry ends.
function rainAt(hours: readonly WeatherHour[], at: number): number {
    const own = hourOf(hours, at);
    if (!own || own.rainMm < TRACE) return 0;
    const middle = own.at - HOUR_MS / 2;
    const side = at < middle ? -1 : 1;
    const fromMiddle = Math.abs(at - middle);
    const next = hourOf(hours, at + side * HOUR_MS)?.rainMm ?? 0;
    const hard = hardness(own.rainMm);
    if (next >= TRACE) return hard + (hardness(next) - hard) * (fromMiddle / HOUR_MS);
    return hard * clamp((HOUR_MS / 2 - fromMiddle) / SHOWER_EDGE_MS);
}

function wetness(hours: readonly WeatherHour[], at: number): number {
    const steps = Array.from({ length: DRYING_STEPS }, (_, i) => i / DRYING_STEPS);
    const left = steps.map((ago) => rainAt(hours, at - ago * DRYING_MS) * 1.8 * (1 - ago));
    return clamp(Math.max(...left));
}

const known = (hours: readonly WeatherHour[], at: number): WeatherHour | undefined => {
    const hour = nearest(hours, at);
    return hour && Math.abs(hour.at - at) <= HOUR_MS ? hour : undefined;
};

export function weatherAt(hours: readonly WeatherHour[], at: number): Weather {
    const cloud = between(hours, at, (hour) => hour.cloud) ?? known(hours, at)?.cloud ?? 0;
    return { cloud: clamp(cloud / 100), rain: rainAt(hours, at), wet: wetness(hours, at) };
}

function sky(cloud: number, mm: number): string {
    if (mm >= 7.6) return 'heavy rain';
    if (mm >= 2.5) return 'rain';
    if (mm >= TRACE) return 'light rain';
    if (cloud >= 0.7) return 'cloudy';
    return cloud >= 0.25 ? 'partly cloudy' : 'clear';
}

export function weatherText(hours: readonly WeatherHour[], at: number): string {
    const hour = known(hours, at);
    if (!hour) return '';
    const mm = hourOf(hours, at)?.rainMm ?? 0;
    return `${Math.round(hour.tempF)}°F, ${sky(weatherAt(hours, at).cloud, mm)}`;
}
