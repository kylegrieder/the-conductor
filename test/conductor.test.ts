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
    return heights.filter((y, i) => y < (heights[i - 1] ?? 0) && y <= (heights[i + 1] ?? 999))
        .length;
};

describe('the conductor', () => {
    it('beats faster when the waits are longer', () => {
        expect(swings({ average: 60 })).toBeGreaterThan(swings({ average: 5 }));
    });

    it('keeps his hands within reach', () => {
        for (const { right, left } of conduct(20)) {
            expect(Math.hypot(right[0] - 137, right[1] - 186)).toBeLessThan(135);
            expect(Math.hypot(left[0] - 179, left[1] - 186)).toBeLessThan(135);
            // Inside the sheet with room for the glove, or it would be cut off
            expect(right[0]).toBeGreaterThan(22);
            expect(left[0]).toBeLessThan(290);
        }
    });

    it('looks over at the park while time moves', () => {
        const faces = (change: Partial<Direction>) => conduct(12, change).slice(120);
        expect(Math.min(...faces({}).map(({ face }) => face))).toBeLessThan(0);
        expect(Math.min(...faces({ watching: true }).map(({ face }) => face))).toBeGreaterThan(0.9);
    });

    it('faces us and moves his mouth while he talks', () => {
        const spread = (change: Partial<Direction>) => {
            const mouths = conduct(3, change).map(({ mouth }) => mouth);
            return Math.max(...mouths) - Math.min(...mouths);
        };
        expect(conduct(3, { talking: true, watching: true }).at(-1)?.face).toBeLessThan(0.3);
        expect(spread({ talking: true })).toBeGreaterThan(spread({}) * 2);
    });

    it('stands still when motion is reduced', () => {
        const poses = conduct(6, { calm: true }).slice(180);
        const spread = (value: (pose: (typeof poses)[number]) => number) =>
            Math.max(...poses.map(value)) - Math.min(...poses.map(value));
        expect(spread(({ right }) => right[1])).toBeLessThan(0.01);
        expect(spread(({ face }) => face)).toBeLessThan(0.01);
        expect(spread(({ blink }) => blink)).toBe(0);
    });

    it('lowers his arms before the music starts', () => {
        const [resting, raised] = [conduct(3, { raise: 0 }).at(-1), conduct(3).at(-1)];
        expect(resting?.left[1] ?? 0).toBeGreaterThan((raised?.left[1] ?? 999) + 40);
    });
});
