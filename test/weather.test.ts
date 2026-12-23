import { describe, expect, it } from 'vitest';

import { FeedError } from '../functions/src/feed/types';
import { parseWeather } from '../functions/src/feed/weather';

const payload = (over: Readonly<Record<string, unknown>> = {}) => ({
    hourly: {
        time: [100],
        temperature_2m: [61.6],
        cloud_cover: [40],
        precipitation: [0.2],
        ...over,
    },
});

describe('parseWeather', () => {
    it('reads hourly weather', () => {
        expect(parseWeather(payload())).toEqual([
            { at: 100_000, tempF: 62, cloud: 40, rainMm: 0.2 },
        ]);
    });

    it('throws FeedError when the arrays differ in length', () => {
        expect(() => parseWeather(payload({ cloud_cover: [] }))).toThrow(FeedError);
    });

    it('throws FeedError when the envelope is wrong', () => {
        expect(() => parseWeather({ error: true })).toThrow(FeedError);
    });

    it('skips an hour with a missing value', () => {
        const hours = parseWeather(
            payload({
                time: [100, 200],
                temperature_2m: [null, 70],
                cloud_cover: [1, 2],
                precipitation: [0, 0],
            }),
        );
        expect(hours.map((h) => h.at)).toEqual([200_000]);
    });
});
