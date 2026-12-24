import { describe, expect, it } from 'vitest';

import { lightAt } from '../page/scene/light';

const numbers = (altitude: number) => Object.values(lightAt(altitude)).flat();

describe('lightAt', () => {
    it('has no sunlight below the horizon', () => {
        expect(lightAt(-6).sunStrength).toBe(0);
    });

    it('is fully night at -10 and fully day at 10', () => {
        expect(lightAt(-10).night).toBe(1);
        expect(lightAt(10).night).toBe(0);
    });

    it('never jumps', () => {
        let before = numbers(-20);
        for (let step = -199; step <= 800; step += 1) {
            const after = numbers(step / 10);
            const jumps = after.map((value, i) => Math.abs(value - (before[i] ?? Number.NaN)));
            expect(Math.max(...jumps)).toBeLessThanOrEqual(0.2);
            before = after;
        }
    });

    it('holds the last colours above 25 degrees', () => {
        expect(lightAt(80)).toEqual(lightAt(25));
    });

    it('holds the first colours below -14 degrees', () => {
        expect(lightAt(-40)).toEqual(lightAt(-14));
    });

    it('gives colours in linear light', () => {
        const [red, green, blue] = lightAt(25).sunColour;
        // #ffeacb converted from sRGB.
        expect(red).toBeCloseTo(1, 5);
        expect(green).toBeCloseTo(0.82279, 4);
        expect(blue).toBeCloseTo(0.5972, 4);
    });
});
