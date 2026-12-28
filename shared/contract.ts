export const STEP_MS = 300_000;
export const SAMPLES = 289;

export const DOWN = -1;
export const CLOSED = -2;
export const OPEN_NO_WAIT = -3;
export const NOT_OBSERVED = -4;

// A show gone from the listing this soon after its start was called off, not finished.
export const CALLED_OFF_MS = 15 * 60_000;

export type Park = 'dl' | 'dca';
export type ShowKind = 'fireworks' | 'parade' | 'show';

export interface Show {
    readonly name: string;
    readonly park: Park;
    readonly at: number;
    readonly kind: ShowKind;
}

export interface WeatherHour {
    readonly at: number;
    readonly tempF: number;
    readonly cloud: number;
    readonly rainMm: number;
}

export interface ForecastPoint {
    readonly at: number;
    readonly wait: number;
}

export interface RideSeries {
    readonly id: string;
    readonly series: readonly number[];
}

export interface RideForecast {
    readonly id: string;
    readonly points: readonly ForecastPoint[];
}

// How busy a park is expected to be on one day, from 1 to 10, as Parky estimates it.
export interface DayCrowd {
    readonly date: string;
    readonly level: number;
    readonly low: number;
    readonly high: number;
}

export type Source = 'parky' | 'themeparks';

export interface ParkSnapshot {
    readonly version: 1;
    readonly end: number;
    readonly stepMs: typeof STEP_MS;
    readonly updatedAt: number;
    readonly rides: readonly RideSeries[];
    readonly shows: readonly Show[];
    readonly weather: readonly WeatherHour[];
    readonly forecast: readonly RideForecast[];
    // Miles an hour on the I-5 past the resort, missing from snapshots saved before it was read.
    readonly traffic?: readonly number[];
    // Yesterday and up to a month ahead, missing until Parky has been read.
    readonly crowds?: Readonly<Record<Park, readonly DayCrowd[]>>;
    // Where the latest waits came from.
    readonly sources?: Readonly<Record<Park, Source>>;
}
