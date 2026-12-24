import { describe, expect, it } from 'vitest';

import { createRandom } from '../page/scene/random';
import { beatLength, notesFor } from '../page/tune';

const bars = (average: number) => {
    const random = createRandom(5);
    return Array.from({ length: 256 }, (_, beat) => notesFor(beat, average, random)).flat();
};

describe('the tune', () => {
    it('gets faster and busier with the parks', () => {
        expect(beatLength(40)).toBeLessThan(beatLength(5));
        expect(beatLength(500)).toBe(beatLength(40));
        expect(bars(40).length).toBeGreaterThan(bars(0).length);
    });

    it('stays quiet and within hearing', () => {
        for (const { pitch, volume, length } of bars(30)) {
            expect(pitch).toBeGreaterThan(50);
            expect(pitch).toBeLessThan(1600);
            expect(volume).toBeLessThanOrEqual(0.16);
            expect(length).toBeGreaterThan(0);
        }
    });

    it('keeps a bass note on every fourth beat', () => {
        expect(notesFor(8, 0, () => 0.99).map(({ shape }) => shape)).toEqual(['triangle']);
        expect(notesFor(9, 0, () => 0.99)).toEqual([]);
    });
});
