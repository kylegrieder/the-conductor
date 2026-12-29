import { describe, expect, it } from 'vitest';

import { findRoom } from '../page/1955/find-room';
import { areaOf, overlaps } from '../page/scene/label-places';

const SCREEN = { width: 390, height: 844 };
const box = (id: string, x: number, y: number, priority = 0) => ({
    ...{ id, x, y, priority },
    ...{ width: 120, height: 24 },
});

describe('names of the lands on a small screen', () => {
    it('slide in from the edge that would cut them off', () => {
        const [found] = findRoom([box('tomorrowland', 370, 400)], SCREEN, []);
        expect(found?.x).toBe(325);
    });

    it('stay away when their place itself is off the screen', () => {
        expect(findRoom([box('hotel', -30, 400)], SCREEN, [])).toEqual([]);
    });

    it('move a line aside for a neighbour with more right to the place', () => {
        const near = box('frontierland', 150, 300, 2);
        const found = findRoom([near, box('fantasyland', 200, 296, 1)], SCREEN, []);
        expect(found.map(({ id }) => id)).toEqual(['frontierland', 'fantasyland']);
        expect(found[0]).toEqual(near);
        const [first, second] = found.map(areaOf);
        expect(first && second && overlaps(first, second)).toBe(false);
    });

    it('never cover a panel', () => {
        const panel = { left: 0, top: 200, right: 390, bottom: 500 };
        expect(findRoom([box('hub', 200, 350)], SCREEN, [panel])).toEqual([]);
    });
});
