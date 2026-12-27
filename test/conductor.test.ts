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
    const heights = conduct(20, change).map(({ baton }) => baton[1]);
    return heights.filter((y, i) => y < (heights[i - 1] ?? 0) && y <= (heights[i + 1] ?? 999))
        .length;
};

describe('the conductor', () => {
    it('beats faster when the waits are longer', () => {
        expect(swings({ average: 60 })).toBeGreaterThan(swings({ average: 5 }));
    });

    it('keeps his hands within reach, and on the sheet', () => {
        for (const { baton, free } of conduct(40)) {
            expect(Math.hypot(baton[0] - 486, baton[1] - 548)).toBeLessThan(400);
            expect(Math.hypot(free[0] - 336, free[1] - 530)).toBeLessThan(300);
            expect(baton[0]).toBeLessThan(820);
            expect(free[0]).toBeGreaterThan(60);
        }
    });

    it('moves a little in every frame, never in jumps', () => {
        const poses = conduct(40, { average: 60 });
        poses.slice(1).forEach(({ baton, free }, i) => {
            const before = poses[i];
            if (!before) return;
            const moved = (a: typeof baton, b: typeof baton) =>
                Math.hypot(a[0] - b[0], a[1] - b[1]);
            expect(moved(baton, before.baton)).toBeLessThan(22);
            expect(moved(free, before.free)).toBeLessThan(22);
        });
        const stuck = poses.filter(({ baton }, i) => baton[1] === poses[i - 1]?.baton[1]);
        expect(stuck.length).toBeLessThan(5);
    });

    it('looks up at the park while time moves', () => {
        const looks = (change: Partial<Direction>) => conduct(12, change).slice(120);
        expect(Math.min(...looks({}).map(({ look }) => look[0]))).toBeLessThan(0);
        expect(Math.min(...looks({ watching: true }).map(({ look }) => look[0]))).toBeGreaterThan(
            0.9,
        );
    });

    it('moves his mouth while he talks', () => {
        const spread = (change: Partial<Direction>) => {
            const mouths = conduct(3, change).map(({ mouth }) => mouth);
            return Math.max(...mouths) - Math.min(...mouths);
        };
        expect(spread({ talking: true })).toBeGreaterThan(spread({}) * 2);
    });

    it('stands still when motion is reduced', () => {
        const poses = conduct(6, { calm: true }).slice(180);
        const spread = (value: (pose: (typeof poses)[number]) => number) =>
            Math.max(...poses.map(value)) - Math.min(...poses.map(value));
        expect(spread(({ baton }) => baton[1])).toBeLessThan(0.01);
        expect(spread(({ look }) => look[0])).toBeLessThan(0.01);
        expect(spread(({ blink }) => blink)).toBe(0);
    });

    it('lowers his arms before the music starts', () => {
        const [resting, raised] = [conduct(3, { raise: 0 }).at(-1), conduct(3).at(-1)];
        expect(resting?.baton[1] ?? 0).toBeGreaterThan((raised?.baton[1] ?? 999) + 40);
    });
});
