import { describe, expect, it } from 'vitest';

import { ALICE_ROUTE, outOf } from '../page/scene/alice';

const shown = ALICE_ROUTE.filter((place) => outOf(place) > 0.05);
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) =>
    Math.hypot(a.x - b.x, a.z - b.z);

describe('the way that Alice’s caterpillars go', () => {
    it('comes out upstairs, runs down the deck and loads on the ground', () => {
        const heights = shown.map(({ y }) => y);
        expect(Math.max(...heights)).toBeGreaterThan(0.4);
        expect(Math.min(...heights)).toBeLessThan(0.05);
    });

    it('leaves room for a car and its riders wherever it passes over itself', () => {
        const low = shown.filter(({ y }) => y < 0.1);
        const high = shown.filter(({ y }) => y > 0.15);
        for (const under of low)
            for (const over of high)
                if (flat(under, over) < 0.1) expect(over.y - under.y).toBeGreaterThan(0.18);
    });

    it('never doubles back too sharply for the humps to follow', () => {
        shown.forEach((place, i) => {
            const [before, after] = [shown[i - 6], shown[i + 6]];
            if (!before || !after || flat(before, after) > 0.3) return;
            const [ax, az] = [place.x - before.x, place.z - before.z];
            const [bx, bz] = [after.x - place.x, after.z - place.z];
            const turn = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));
            expect(turn).toBeLessThan(1.4);
        });
    });
});
