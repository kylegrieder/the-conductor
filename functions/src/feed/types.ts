import type { ForecastPoint } from '../../../shared/contract';

export interface Reading {
    readonly rideId: string;
    readonly at: number;
    readonly value: number;
}

export interface RawShowtimes {
    readonly name: string;
    readonly starts: readonly number[];
}

export interface LiveResult {
    readonly readings: readonly Reading[];
    readonly forecast: ReadonlyMap<string, readonly ForecastPoint[]>;
    readonly showtimes: readonly RawShowtimes[];
}

// What the sources say together, with no showtimes when none of them could list any.
export interface MergedLive extends Omit<LiveResult, 'showtimes'> {
    readonly showtimes: readonly RawShowtimes[] | undefined;
}

export class FeedError extends Error {
    override readonly name = 'FeedError';
}
