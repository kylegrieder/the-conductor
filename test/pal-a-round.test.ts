import { describe, expect, it } from 'vitest';

import { CABINS, cabinAt, WHEEL_RADIUS } from '../page/scene/pal-a-round';

const all = (seconds: number) => Array.from({ length: CABINS }, (_, i) => cabinAt(i, seconds));
const moments = Array.from({ length: 240 }, (_, i) => i * 0.7);

describe('cabinAt', () => {
    it('keeps 8 cabins on the rim while the other 16 slide', () => {
        const spread = Array.from({ length: CABINS }, (_, i) => {
            const reach = moments.map((t) => Math.hypot(cabinAt(i, t).x, cabinAt(i, t).y));
            return Math.max(...reach) - Math.min(...reach);
        });
        expect(spread.filter((change) => change < 0.001)).toHaveLength(8);
        expect(spread.filter((change) => change > 0.2)).toHaveLength(16);
    });

    it('never leaves the wheel or lets two cabins touch', () => {
        for (const cabins of moments.map(all)) {
            cabins.forEach((a, i) => {
                expect(Math.hypot(a.x, a.y)).toBeLessThanOrEqual(WHEEL_RADIUS + 0.001);
                for (const b of cabins.slice(i + 1)) {
                    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.3);
                }
            });
        }
    });

    it('swings both ways without tipping over', () => {
        const swings = moments.map((t) => cabinAt(1, t).swing);
        expect(Math.min(...swings)).toBeLessThan(-0.1);
        expect(Math.max(...swings)).toBeGreaterThan(0.1);
        expect(Math.max(...swings.map(Math.abs))).toBeLessThan(0.7);
    });

    it('moves smoothly', () => {
        for (let t = 0; t < 60; t += 1 / 30) {
            const [a, b] = [cabinAt(1, t), cabinAt(1, t + 1 / 30)];
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.06);
            expect(Math.abs(a.swing - b.swing)).toBeLessThan(0.06);
        }
    });
});
