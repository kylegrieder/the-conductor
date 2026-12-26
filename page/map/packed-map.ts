import type { ResortMap } from './types';

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

const isFlat = (value: readonly Json[]): value is readonly number[] =>
    value.length > 0 && value.every((item) => typeof item === 'number');

function mapFlats(value: Json, change: (flat: readonly number[]) => readonly number[]): Json {
    if (Array.isArray(value)) {
        const list = value as readonly Json[];
        return isFlat(list) ? change(list) : list.map((item) => mapFlats(item, change));
    }
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, mapFlats(item, change)]),
    );
}

// Neighbouring corners differ by little, so steps between them compress far better than places.
const toSteps = (flat: readonly number[]): readonly number[] =>
    flat.map((value, i) => +((value - (i < 2 ? 0 : (flat[i - 2] ?? 0))) * 10).toFixed(2));

function fromSteps(steps: readonly number[]): readonly number[] {
    const sums = [0, 0];
    return steps.map((step, i) => {
        const sum = (sums[i % 2] ?? 0) + step;
        sums[i % 2] = sum;
        // Adding up fractions leaves tiny errors behind, and may leave a negative zero
        return Math.round(sum * 100) / 1000 || 0;
    });
}

export const packMap = (map: ResortMap): string =>
    JSON.stringify(mapFlats(JSON.parse(JSON.stringify(map)) as Json, toSteps));

export const unpackMap = (packed: unknown): ResortMap =>
    mapFlats(packed as Json, fromSteps) as unknown as ResortMap;
