import { SAMPLES, STEP_MS, type ParkSnapshot } from '../shared/contract';

// 2 pm in Los Angeles on an invented summer day.
export const NOW = Date.parse('2026-07-15T21:00:00Z');

export function flatSeries(last: number, rest: number = last): number[] {
    return [...Array<number>(SAMPLES - 1).fill(rest), last];
}

export function makeSnapshot(over: Partial<ParkSnapshot> = {}): ParkSnapshot {
    return {
        version: 1,
        end: NOW,
        stepMs: STEP_MS,
        updatedAt: NOW,
        rides: [],
        shows: [],
        weather: [],
        forecast: [],
        ...over,
    };
}
