import { describe, expect, it } from 'vitest';

import { press } from '../page/controls';
import { areaView, tierAt, ZOOMS } from '../page/scene/areas';
import { viewOf, WHOLE_RESORT, type Orbit } from '../page/scene/camera';
import { flattened, FLAT_ZOOM, placeChips, unflattened, type Chip } from '../page/scene/flat-map';
import { overlaps } from '../page/scene/label-places';
import { freshState } from '../page/store';

const SCREEN = { width: 390, height: 800 };
const chip = (id: string, x: number, y: number, name = 'A ride', priority = 0): Chip => ({
    ...{ id, x, y, name, priority },
    width: 50,
});

describe('the one-hand map', () => {
    it('keeps north up, whichever way the camera was turned', () => {
        for (const turn of [0.2, 3.14, 6.5, -4, 20]) {
            const view = flattened({ ...WHOLE_RESORT, turn });
            expect(Math.sin(view.turn)).toBeCloseTo(0);
            expect(Math.cos(view.turn)).toBeCloseTo(1);
            expect(Math.abs(view.turn - turn)).toBeLessThanOrEqual(Math.PI + 1e-9);
        }
    });

    it('zooms only a little, and never so far that the rides lose their names', () => {
        const at = (distance: number) => flattened({ ...WHOLE_RESORT, distance }).distance;
        expect(at(1)).toBe(FLAT_ZOOM.nearest);
        expect(at(500)).toBe(FLAT_ZOOM.furthest);
        expect(FLAT_ZOOM.furthest / FLAT_ZOOM.nearest).toBeLessThan(3);
        expect(tierAt(FLAT_ZOOM.furthest, 'lands', ZOOMS)).toBe('rides');
    });

    it('stays over whatever the visitor flies to', () => {
        const views = [viewOf('dl'), viewOf('dca'), areaView('Cars Land')] as Orbit[];
        for (const view of views) expect(flattened(view)).toMatchObject({ x: view.x, z: view.z });
    });

    it('starts over the middle of Disneyland when the whole resort was in view', () => {
        expect(flattened(WHOLE_RESORT)).toMatchObject({ x: 0, z: -36 });
    });

    it('leans the camera back over when it is turned off', () => {
        const flat = flattened(WHOLE_RESORT);
        expect(unflattened(flat).tilt).toBeLessThan(flat.tilt - 0.3);
        expect(unflattened(flat)).toMatchObject({ x: flat.x, z: flat.z });
    });

    it('is turned on and off by its button', () => {
        const state = freshState(0);
        expect(press(state, 'flat')).toEqual({ flat: true });
        expect(press({ ...state, flat: true }, 'flat')).toEqual({ flat: false });
    });
});

describe('placeChips', () => {
    it('shows every wait on the screen, moving aside those that would cover another', () => {
        const chips = Array.from({ length: 8 }, (_, i) => chip(`${i}`, 200 + i * 6, 300 + i * 4));
        const placed = placeChips(chips, SCREEN, new Map());
        expect(placed.size).toBe(8);
        const areas = [...placed.values()].map(({ area }) => area);
        areas.forEach((area, i) =>
            areas.slice(i + 1).forEach((other) => expect(overlaps(area, other)).toBe(false)),
        );
    });

    it('adds the names that fit, and never one over a wait', () => {
        const placed = placeChips([chip('a', 200, 300), chip('b', 200, 330)], SCREEN, new Map());
        expect(placed.get('b')?.named).toBe(true);
        expect(placed.get('a')?.named).toBe(false);
    });

    it('hides what is off the screen or behind the words on it', () => {
        const words = [{ left: 0, top: 0, right: 390, bottom: 60 }];
        const chips = [chip('off', -80, 300), chip('under', 200, 50), chip('seen', 200, 300)];
        expect([...placeChips(chips, SCREEN, new Map(), words).keys()]).toEqual(['seen']);
    });

    it('never moves a wait aside to behind the words or off the screen', () => {
        const words = [{ left: 0, top: 0, right: 390, bottom: 60 }];
        const chips = Array.from({ length: 5 }, (_, i) => chip(`${i}`, 30 + i, 86 + i));
        const placed = [...placeChips(chips, SCREEN, new Map(), words).values()];
        expect(placed).toHaveLength(5);
        for (const { area } of placed) {
            expect(area.top).toBeGreaterThanOrEqual(60);
            expect(area.left).toBeGreaterThanOrEqual(0);
        }
    });

    it('leaves a wait where it stood while it still fits there', () => {
        const both = [chip('a', 200, 300, 'A', 1), chip('b', 210, 304)];
        const first = placeChips(both, SCREEN, new Map());
        const moved = first.get('b')?.aside;
        const apart = [chip('a', 200, 300, 'A', 1), chip('b', 222, 304)];
        expect(placeChips(apart, SCREEN, new Map([['b', moved ?? 0]])).get('b')?.aside).toBe(moved);
    });
});
