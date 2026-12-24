import { describe, expect, it } from 'vitest';

import { RIDE_FACTS } from '../page/ride-facts';
import { RIDES } from '../shared/rides';

const all = Object.entries(RIDE_FACTS);
const words = (text: string) => text.split(/\s+/).length;

describe('the facts about each ride', () => {
    it('cover every ride and nothing else', () => {
        expect(Object.keys(RIDE_FACTS).sort()).toEqual(RIDES.map(({ id }) => id).sort());
    });

    it('stay short enough for a small panel', () => {
        for (const [id, { about, fact }] of all) {
            expect(words(about), id).toBeLessThanOrEqual(40);
            expect(words(fact ?? ''), id).toBeLessThanOrEqual(35);
        }
    });

    it('hold believable years and heights', () => {
        for (const [id, { opened, minHeightInches }] of all) {
            if (opened !== undefined) expect(opened, id).toBeGreaterThanOrEqual(1955);
            if (opened !== undefined) expect(opened, id).toBeLessThanOrEqual(2026);
            if (typeof minHeightInches !== 'number') continue;
            expect(minHeightInches, id).toBeGreaterThanOrEqual(32);
            expect(minHeightInches, id).toBeLessThanOrEqual(54);
        }
    });

    it('give each ride its own video', () => {
        const ids = all.flatMap(([, { youtube }]) => (youtube ? [youtube.id] : []));
        for (const id of ids) expect(id).toMatch(/^[\w-]{11}$/);
        expect(new Set(ids).size).toBe(ids.length);
    });
});
