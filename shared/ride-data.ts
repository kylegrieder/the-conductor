import type { Park } from './contract';

export interface HourWait {
    readonly hour: number;
    readonly wait: number;
}

export interface DayHours {
    readonly date: string;
    readonly hours: readonly HourWait[];
}

export interface RideRecord {
    readonly at: number;
    // Today and tomorrow, as they were when this was read.
    readonly days: readonly DayHours[];
    // Minutes out of order on each day up to this date, oldest first, between 8 am and midnight.
    readonly downTo?: string;
    readonly down?: readonly number[];
}

export interface Reliability {
    readonly upPercent: number;
    readonly perDay: number;
    readonly minutesEach: number;
}

export interface Lane {
    readonly kind: 'multi' | 'single';
    // Missing once today's have all gone.
    readonly returnAt?: number;
    readonly price?: number;
}

export interface ParkLanes {
    readonly at: number;
    readonly multiPassPrice?: number;
    readonly rides: Readonly<Record<string, Lane>>;
}

export interface ParkReliability {
    readonly at: number;
    readonly rides: Readonly<Record<string, Reliability>>;
}

export interface RideData {
    readonly version: 1;
    readonly records: Readonly<Record<string, RideRecord>>;
    readonly lanes: Partial<Readonly<Record<Park, ParkLanes>>>;
    readonly reliability: Partial<Readonly<Record<Park, ParkReliability>>>;
}

export const NO_RIDE_DATA: RideData = { version: 1, records: {}, lanes: {}, reliability: {} };
