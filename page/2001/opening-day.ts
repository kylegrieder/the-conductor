// Anaheim keeps Pacific Standard Time in February, eight hours behind UTC.
const MIDNIGHT = Date.UTC(2001, 1, 8, 8);
const MINUTE_MS = 60_000;

export const OPENING_MINUTE = 14 * 60;

// Nobody published how full the parks were by the hour, so this only empties them overnight.
const hourOf = (ms: number): number => (ms - MIDNIGHT) / MINUTE_MS / 60;
export function crowdAt(ms: number): number {
    const hour = hourOf(ms);
    return Math.min(0.6, Math.max(0, Math.min((hour - 7) / 4, (23 - hour) / 4)));
}

// Nor was the traffic kept, so it only thins out at night.
export const trafficAt = (ms: number): number => (hourOf(ms) > 6 && hourOf(ms) < 22 ? 0.55 : 0.2);

// The moment that a minute of 8 February 2001 stands for, in the milliseconds the sky is told.
export const momentAt = (minute: number): number => MIDNIGHT + minute * MINUTE_MS;
