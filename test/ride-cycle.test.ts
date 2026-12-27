import { describe, expect, it } from 'vitest';

import { cycleAt, type Cycle } from '../page/scene/ride-cycle';

const RIDE: Cycle = { run: 60, rest: 20, ramp: 6 };
const clock = { power: 0, turned: 0 };
const at = (seconds: number) => ({ ...cycleAt(RIDE, seconds, clock) });

describe('a ride’s run', () => {
    it('starts at rest, reaches full speed and comes to rest again', () => {
        expect(at(0).power).toBe(0);
        expect(at(3).power).toBeCloseTo(0.5);
        expect(at(30).power).toBe(1);
        expect(at(57).power).toBeCloseTo(0.5);
        expect(at(70).power).toBe(0);
        expect(at(110).power).toBe(1);
    });

    it('turns only as fast as it is going, without a jump from one run to the next', () => {
        const step = 1 / 60;
        for (let t = 0; t < 200; t += step) {
            const [before, after] = [at(t), at(t + step)];
            const middle = (before.power + after.power) / 2;
            expect(after.turned - before.turned).toBeCloseTo(middle * step, 3);
        }
    });
});
