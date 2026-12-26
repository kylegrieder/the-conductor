import { describe, expect, it } from 'vitest';

import { createConductor, type Direction } from '../page/scene/mickey/conductor';

const CALM: Direction = { average: 20, watching: false, talking: false, raise: 1, calm: false };
const conduct = (seconds: number, change: Partial<Direction> = {}) => {
    const conductor = createConductor();
    return Array.from({ length: seconds * 60 }, () =>
        conductor.move(1 / 60, { ...CALM, ...change }),
    );
};
const swings = (change: Partial<Direction>) => {
    const heights = conduct(20, change).map(({ right }) => right[1]);
    return heights.filter((y, i) => y < (heights[i - 1] ?? 0) && y <= (heights[i + 1] ?? 9)).length;
};

describe('the conductor', () => {
    it('beats faster when the waits are longer', () => {
        expect(swings({ average: 60 })).toBeGreaterThan(swings({ average: 5 }));
    });

    it('keeps his hands within reach', () => {
        for (const { right, left } of conduct(20)) {
            expect(Math.hypot(right[0] + 0.36, right[1] - 2.1, right[2])).toBeLessThan(1.8);
            expect(Math.hypot(left[0] - 0.36, left[1] - 2.1, left[2])).toBeLessThan(1.8);
        }
    });

    it('turns to watch the park while time moves', () => {
        expect(conduct(3).at(-1)?.turn).toBeLessThan(0.6);
        expect(conduct(3, { watching: true }).at(-1)?.turn).toBeGreaterThan(2.2);
    });

    it('faces us and moves his mouth while he talks', () => {
        const spread = (change: Partial<Direction>) => {
            const mouths = conduct(3, change).map(({ mouth }) => mouth);
            return Math.max(...mouths) - Math.min(...mouths);
        };
        expect(conduct(3, { talking: true, watching: true }).at(-1)?.turn).toBeLessThan(0.6);
        expect(spread({ talking: true })).toBeGreaterThan(spread({}) * 2);
    });

    it('stands still when motion is reduced', () => {
        const poses = conduct(6, { calm: true }).slice(180);
        const spread = (value: (pose: (typeof poses)[number]) => number) =>
            Math.max(...poses.map(value)) - Math.min(...poses.map(value));
        expect(spread(({ right }) => right[1])).toBeLessThan(0.01);
        expect(spread(({ head }) => head.yaw)).toBeLessThan(0.01);
        expect(spread(({ blink }) => blink)).toBe(0);
    });

    it('lowers his arms before the music starts', () => {
        const [resting, raised] = [conduct(3, { raise: 0 }).at(-1), conduct(3).at(-1)];
        expect(resting?.left[1] ?? 9).toBeLessThan((raised?.left[1] ?? 0) - 0.4);
    });
});
