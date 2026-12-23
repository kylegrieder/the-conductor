import { z } from 'zod';

import type { WeatherHour } from '../../../shared/contract';
import { FeedError } from './types';

const column = z.array(z.number().nullable().catch(null));
const envelope = z.object({
    hourly: z
        .object({
            time: column,
            temperature_2m: column,
            cloud_cover: column,
            precipitation: column,
        })
        .refine((hourly) =>
            Object.values(hourly).every((values) => values.length === hourly.time.length),
        ),
});

export function parseWeather(payload: unknown): WeatherHour[] {
    const result = envelope.safeParse(payload);
    if (!result.success) {
        throw new FeedError('Unexpected weather payload', { cause: result.error });
    }
    const { time, temperature_2m, cloud_cover, precipitation } = result.data.hourly;
    return time.flatMap((seconds, i) => {
        const temp = temperature_2m[i];
        const cloud = cloud_cover[i];
        const rainMm = precipitation[i];
        // Open-Meteo sends null for hours it has no model value for.
        if (seconds == null || temp == null || cloud == null || rainMm == null) return [];
        return [{ at: seconds * 1000, tempF: Math.round(temp), cloud, rainMm }];
    });
}
