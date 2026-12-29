// Anaheim kept Pacific Standard Time all that winter, eight hours behind UTC.
const MIDNIGHT = Date.UTC(1955, 11, 31, 8);
const MINUTE_MS = 60_000;

export const DAY_MINUTES = 24 * 60;
export const OPENING_MINUTE = 14 * 60 + 40;

// The moment that a minute of 31 December 1955 stands for, in the milliseconds the sky is told.
export const momentAt = (minute: number): number => MIDNIGHT + minute * MINUTE_MS;

// Nobody wrote down how full the park was by the hour, so this only empties it overnight.
export function crowdAt(ms: number): number {
    const hour = (ms - MIDNIGHT) / MINUTE_MS / 60;
    const [arrived, left] = [(hour - 9) / 2, (24 - hour) / 3];
    return Math.min(1, Math.max(0, Math.min(arrived, left)));
}

export function clockAt(minute: number): string {
    const whole = Math.min(DAY_MINUTES - 1, Math.max(0, Math.round(minute)));
    const hour = Math.floor(whole / 60);
    const past = String(whole % 60).padStart(2, '0');
    return `${hour % 12 || 12}:${past} ${hour < 12 ? 'AM' : 'PM'}`;
}
