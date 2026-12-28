import { describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { eyeOf, WHOLE_RESORT, type Move } from '../page/scene/camera';
import { lastsMs, PROGRAMMES } from '../page/scene/parade-route';
import { lifted, paradeSpot, showView } from '../page/scene/show-view';
import { createViewer } from '../page/scene/viewer';
import { MIDDLE } from '../page/scene/world-of-color-water';
import { RESORT } from './map-fixture';

const START = Date.parse('2026-12-27T15:15:00-08:00');
const MINUTE = 60_000;
const parade = (name: string, at = START): Show => ({ name, park: 'dl', at, kind: 'parade' });

describe('where to watch a show from', () => {
    it('faces the wheel across the water for World of Color', () => {
        const show: Show = { ...parade('World of Color'), kind: 'show' };
        const view = showView(RESORT, [show], show, START);
        expect(view).toMatchObject(MIDDLE);
        const [x, , z] = view ? eyeOf(view) : [0, 0, 0];
        // The audience's side of the bay is to the north and east of the platform.
        expect(x).toBeGreaterThan(MIDDLE.x);
        expect(z).toBeLessThan(MIDDLE.z);
    });

    it.each(PROGRAMMES)('goes along with $listed from one end to the other', (programme) => {
        const shows = [parade(programme.listed)];
        const spots = Array.from({ length: 60 }, (_, i) =>
            paradeSpot(shows, programme.listed, START + (i / 60) * lastsMs(programme)),
        );
        const [first, last] = [spots[0], spots.at(-1)];
        const [from, to] = [programme.curve.getPointAt(0), programme.curve.getPointAt(1)];
        expect(Math.hypot((first?.x ?? 99) - from.x, (first?.z ?? 99) - from.z)).toBeLessThan(0.1);
        expect(Math.hypot((last?.x ?? 99) - to.x, (last?.z ?? 99) - to.z)).toBeLessThan(0.1);
    });

    it('starts from the other gate for a parade that goes the other way', () => {
        const [christmas] = PROGRAMMES;
        const later = START + 135 * MINUTE;
        const name = christmas?.listed ?? '';
        const shows = [parade(name), parade(name, later)];
        const end = christmas?.curve.getPointAt(1);
        expect(paradeSpot(shows, name, later)).toMatchObject({ x: end?.x, z: end?.z });
    });

    it('looks across the river at Fantasmic!', () => {
        const show: Show = { ...parade('Fantasmic!'), kind: 'show' };
        const view = showView(RESORT, [show], show, START);
        expect(view?.x).toBeCloseTo(-20.15);
        expect(view?.z).toBeLessThan(-29);
    });

    it('has no place for a show that is not drawn', () => {
        const show: Show = { ...parade('Storytelling at Royal Theatre'), kind: 'show' };
        expect(showView(RESORT, [show], show, START)).toBeUndefined();
    });
});

describe('on a small screen', () => {
    it('draws the show higher up, clear of Mickey', () => {
        const view = { ...WHOLE_RESORT, x: 0, z: 0, turn: 0 };
        // Aiming nearer to the camera leaves the show above the middle of the picture.
        expect(lifted(view).z).toBeGreaterThan(5);
        expect(lifted(view)).toMatchObject({ distance: view.distance, tilt: view.tilt });
    });
});

describe('following a parade', () => {
    const setUp = (calm = false, onMove: (move: Move) => void = () => undefined) => {
        vi.stubGlobal('window', { innerWidth: 1400 });
        const canvas = Object.assign(new EventTarget(), { clientHeight: 800 });
        const viewer = createViewer(
            canvas as unknown as HTMLCanvasElement,
            calm,
            onMove,
            () => true,
        );
        viewer.resize(1.6);
        const press = (key: string) =>
            canvas.dispatchEvent(Object.assign(new Event('keydown'), { key }));
        const settle = () => {
            for (let i = 0; i < 200; i++) viewer.move(0.05);
            return viewer.orbit();
        };
        viewer.flyTo({ ...WHOLE_RESORT, x: 0, z: 0 });
        viewer.follow({ x: 0, z: 0 });
        return { viewer, press, settle };
    };

    it('keeps the way the visitor has turned', () => {
        const { viewer, press, settle } = setUp();
        press('ArrowLeft');
        const { turn } = settle();
        viewer.follow({ x: 3, z: 4 });
        const orbit = settle();
        expect(orbit.x).toBeCloseTo(3, 2);
        expect(orbit.z).toBeCloseTo(4, 2);
        expect(orbit.turn).toBeCloseTo(turn, 5);
        vi.unstubAllGlobals();
    });

    it('says when the visitor goes back to the whole resort, and stays there', () => {
        const onMove = vi.fn();
        const { viewer, press, settle } = setUp(false, onMove);
        press('Home');
        expect(onMove).toHaveBeenCalledWith({ kind: 'home' });
        viewer.follow(undefined);
        viewer.follow({ x: 6, z: 8 });
        expect(settle().x).toBeCloseTo(WHOLE_RESORT.x, 2);
        vi.unstubAllGlobals();
    });

    it('starts afresh from each place it flies to', () => {
        const { viewer, settle } = setUp();
        viewer.flyTo({ ...WHOLE_RESORT, x: 20, z: 20 });
        viewer.follow({ x: 20, z: 20 });
        viewer.follow({ x: 21, z: 20 });
        expect(settle().x).toBeCloseTo(21, 2);
        vi.unstubAllGlobals();
    });

    it('moves in strides rather than gliding where motion is reduced', () => {
        const { viewer, settle } = setUp(true);
        viewer.follow({ x: 3, z: 0 });
        expect(settle().x).toBeCloseTo(0, 5);
        viewer.follow({ x: 8, z: 0 });
        expect(settle().x).toBeCloseTo(8, 5);
        vi.unstubAllGlobals();
    });
});
