import { describe, expect, it } from 'vitest';

import { createStillness } from '../page/scene/stillness';

const drawn = (stillness: ReturnType<typeof createStillness>, from: number, to: number) => {
    let count = 0;
    for (let at = from; at < to; at += 16) if (stillness.due(at)) count++;
    return count;
};

describe('createStillness', () => {
    it('draws every frame while things move', () => {
        expect(drawn(createStillness(false), 0, 1600)).toBe(100);
    });

    it('rests when motion is reduced and nothing has changed', () => {
        const still = createStillness(true);
        expect(drawn(still, 0, 1600)).toBeLessThan(10);
        expect(drawn(still, 1600, 5000)).toBe(0);
        still.wake();
        expect(drawn(still, 5000, 6600)).toBeGreaterThan(1);
    });

    it('still follows the sun', () => {
        const still = createStillness(true);
        drawn(still, 0, 1600);
        expect(drawn(still, 1600, 62_000)).toBeGreaterThan(1);
    });
});
it('limits idle draws and immediately allows interaction', () => {
    const still = createStillness(false);
    let count = 0;
    for (let i = 1; i <= 60; i++) if (still.due((i * 1000) / 60, 15)) count++;
    expect(count).toBe(15);
    expect(still.due(1001)).toBe(true);
});
