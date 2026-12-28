import type { Park } from './contract';

export interface Longest {
    readonly ride: string;
    readonly wait: number;
    readonly at: number;
}

export interface DaySummary {
    readonly date: string;
    // The average posted wait, or null for a park that no waits were read from.
    readonly average: Readonly<Record<Park, number | null>>;
    readonly longest: Longest;
}

export interface RideLog {
    // On how many days it posted a wait or ran at all.
    readonly days: number;
    readonly longest?: Omit<Longest, 'ride'>;
    readonly downMinutes: number;
    readonly breakdowns: number;
}

export interface RecordBook {
    readonly version: 1;
    // Oldest first.
    readonly days: readonly DaySummary[];
    readonly rides: Readonly<Record<string, RideLog>>;
}

export const EMPTY_BOOK: RecordBook = { version: 1, days: [], rides: {} };
