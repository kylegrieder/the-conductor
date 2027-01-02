import { describe, expect, it } from 'vitest';

import { contains, ring } from '../page/scene/outline';
import { WORKSHOP_ROOFS } from '../page/scene/web-workshop';

describe('the machines on the roof of the WEB Workshop', () => {
    it.each(WORKSHOP_ROOFS)('stand on their own roof at $plan.high', ({ plan, on, clear }) => {
        const units = Object.values(plan.units).flat();
        expect(units.length).toBeGreaterThan(2);
        const turn = plan.turn ?? 0;
        for (const [x, z, wide, deep] of units) {
            for (const [a, b] of [
                [-1, -1],
                [-1, 1],
                [1, -1],
                [1, 1],
            ] as const) {
                const [along, across] = [(a * wide) / 2, (b * deep) / 2];
                const cx = x + along * Math.cos(turn) + across * Math.sin(turn);
                const cz = z - along * Math.sin(turn) + across * Math.cos(turn);
                expect({ x, z, on: contains(ring(on), cx, cz) }).toEqual({ x, z, on: true });
                const under = clear.some((flat) => contains(ring(flat), cx, cz));
                expect({ x, z, under }).toEqual({ x, z, under: false });
            }
        }
    });
});
