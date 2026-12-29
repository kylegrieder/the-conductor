import { describe, expect, it } from 'vitest';

import {
    drifted,
    fitted,
    listenForMoves,
    moved,
    rideView,
    viewOf,
    WHOLE_RESORT,
    type Move,
    type Orbit,
} from '../page/scene/camera';

const repeat = (move: Move, times: number) =>
    Array<Move>(times)
        .fill(move)
        .reduce<Orbit>((orbit, next) => moved(orbit, next), WHOLE_RESORT);

describe('moved', () => {
    it('never pulls back when a visitor zooms in from a view closer than the usual limit', () => {
        const close = { ...WHOLE_RESORT, distance: 9 };
        expect(moved(close, { kind: 'zoom', factor: 0.85 }).distance).toBe(9);
        expect(moved(close, { kind: 'zoom', factor: 1.2 }).distance).toBeCloseTo(10.8);
        expect(moved(WHOLE_RESORT, { kind: 'zoom', factor: 0.01 }).distance).toBe(14);
    });

    it('keeps the camera above the ground', () => {
        expect(repeat({ kind: 'drag', dx: 0, dy: -500 }, 20).tilt).toBeCloseTo(0.12);
        expect(repeat({ kind: 'drag', dx: 0, dy: 500 }, 20).tilt).toBeCloseTo(1.45);
    });

    it('turns the way it is dragged', () => {
        expect(moved(WHOLE_RESORT, { kind: 'drag', dx: 100, dy: 0 }).turn).toBeLessThan(
            WHOLE_RESORT.turn,
        );
    });

    it('limits zoom', () => {
        expect(repeat({ kind: 'zoom', factor: 0.5 }, 20).distance).toBe(14);
        expect(repeat({ kind: 'zoom', factor: 2 }, 20).distance).toBe(240);
    });

    it('slides the ground along with the finger', () => {
        const facingNorth = { ...WHOLE_RESORT, turn: 0 };
        const after = moved(facingNorth, { kind: 'pan', dx: 0.1, dy: 0.1 });
        expect(after.x).toBeLessThan(facingNorth.x);
        expect(after.z).toBeLessThan(facingNorth.z);
        const facingWest = moved(
            { ...facingNorth, turn: Math.PI / 2 },
            { kind: 'pan', dx: 0.1, dy: 0 },
        );
        expect(facingWest.z).toBeGreaterThan(facingNorth.z);
        expect(facingWest.x).toBeCloseTo(facingNorth.x);
    });

    it('moves the same share of the view whether near or far', () => {
        const move: Move = { kind: 'pan', dx: 0.1, dy: 0 };
        const shift = (orbit: Orbit) => orbit.x - moved({ ...orbit, turn: 0 }, move).x;
        const near = { ...WHOLE_RESORT, distance: 20 };
        expect(shift({ ...near, distance: 40 }) / shift(near)).toBeCloseTo(2);
    });

    it('stops at the edge of the resort', () => {
        const { x, z } = repeat({ kind: 'pan', dx: -5, dy: -5 }, 50);
        expect(Math.abs(x)).toBeLessThan(90);
        expect(Math.abs(z)).toBeLessThan(90);
    });

    it('returns home', () => {
        const away = repeat({ kind: 'drag', dx: 300, dy: 80 }, 3);
        expect(moved(away, { kind: 'home' })).toEqual(WHOLE_RESORT);
    });
});

describe('fitted', () => {
    it('pulls back on a phone', () => {
        expect(fitted(WHOLE_RESORT, 0.46, true).distance).toBeCloseTo(WHOLE_RESORT.distance * 1.5);
    });

    it('keeps the normal distance on a wide screen', () => {
        expect(fitted(WHOLE_RESORT, 16 / 9, false).distance).toBe(WHOLE_RESORT.distance);
    });
});

describe('drifted', () => {
    const steps = (seconds: number) =>
        Array.from({ length: seconds * 10 }, (_, i) => i / 10).reduce<Orbit>(
            (orbit, at) => drifted(orbit, at, 0.1),
            WHOLE_RESORT,
        );

    it('leaves the camera alone just after it was moved', () => {
        expect(steps(4)).toEqual(WHOLE_RESORT);
    });

    it('sways a little when left alone, without wandering off', () => {
        expect(steps(20).turn).not.toBe(WHOLE_RESORT.turn);
        expect(Math.abs(steps(600).turn - WHOLE_RESORT.turn)).toBeLessThan(0.4);
    });
});

describe('listenForMoves', () => {
    interface Pointer {
        readonly x: number;
        readonly id?: number;
        readonly button?: number;
        readonly shiftKey?: boolean;
    }
    function pointer(type: string, { x, id = 1, button = 0, shiftKey = false }: Pointer): Event {
        const details = { pointerId: id, clientX: x, clientY: 0, button, shiftKey };
        return Object.assign(new Event(type), details);
    }
    function listen() {
        const parts = { setPointerCapture: () => undefined, clientHeight: 100 };
        const target = Object.assign(new EventTarget(), parts);
        const moves: Move[] = [];
        listenForMoves(target as unknown as HTMLElement, (move) => moves.push(move));
        const send = (type: string, details: Pointer) =>
            target.dispatchEvent(pointer(type, details));
        return { target, moves, send };
    }

    it('turns with one finger', () => {
        const { send, moves } = listen();
        send('pointerdown', { x: 0 });
        send('pointermove', { x: 5 });
        expect(moves).toEqual([{ kind: 'drag', dx: 5, dy: 0 }]);
    });

    it('pans with the right button or with Shift held', () => {
        for (const held of [{ button: 2 }, { shiftKey: true }]) {
            const { send, moves } = listen();
            send('pointerdown', { x: 0, ...held });
            send('pointermove', { x: 5 });
            expect(moves).toEqual([{ kind: 'pan', dx: 0.05, dy: 0 }]);
        }
    });

    it('pans when two fingers slide together', () => {
        const { send, moves } = listen();
        send('pointerdown', { x: 0, id: 1 });
        send('pointerdown', { x: 50, id: 2 });
        send('pointermove', { x: 10, id: 1 });
        send('pointermove', { x: 60, id: 2 });
        const total = (kind: 'pan' | 'zoom') => moves.filter((move) => move.kind === kind);
        const across = total('pan').reduce(
            (sum, move) => sum + (move.kind === 'pan' ? move.dx : 0),
            0,
        );
        const zoom = total('zoom').reduce(
            (all, move) => all * (move.kind === 'zoom' ? move.factor : 1),
            1,
        );
        expect(across).toBeCloseTo(0.1);
        expect(zoom).toBeCloseTo(1);
    });

    it('keeps panning when one of two fingers lifts first', () => {
        const { moves, send } = listen();
        send('pointerdown', { x: 0, id: 1 });
        send('pointerdown', { x: 50, id: 2 });
        send('pointerup', { x: 50, id: 2 });
        send('pointermove', { x: 5, id: 1 });
        send('pointerup', { x: 5, id: 1 });
        send('pointerdown', { x: 0, id: 3 });
        send('pointermove', { x: 5, id: 3 });
        expect(moves.map(({ kind }) => kind)).toEqual(['pan', 'drag']);
    });

    it('zooms faster for a trackpad pinch, without leaping on Ctrl and the wheel', () => {
        const zoomFor = (deltaY: number, ctrlKey: boolean) => {
            const { moves, target } = listen();
            target.dispatchEvent(Object.assign(new Event('wheel'), { deltaY, ctrlKey }));
            const [move] = moves;
            return move?.kind === 'zoom' ? move.factor : 1;
        };
        expect(zoomFor(5, true)).toBeGreaterThan(1.04);
        expect(zoomFor(5, false)).toBeLessThan(1.01);
        expect(zoomFor(120, true)).toBeLessThan(1.3);
    });

    it('pans with Shift and an arrow key', () => {
        const { target, moves } = listen();
        const press = { key: 'ArrowLeft', shiftKey: true };
        target.dispatchEvent(Object.assign(new Event('keydown'), press));
        expect(moves).toEqual([{ kind: 'pan', dx: 0.08, dy: 0 }]);
    });

    it('lets go when the browser takes the pointer away', () => {
        const { send, moves } = listen();
        send('pointerdown', { x: 0 });
        send('lostpointercapture', { x: 0 });
        send('pointermove', { x: 5 });
        expect(moves).toEqual([]);
    });
});

describe('flying to a park', () => {
    it('comes closer to the park asked for, and home again', () => {
        const [north, south] = [viewOf('dl'), viewOf('dca')];
        expect(north.z).toBeLessThan(south.z);
        expect(north.distance).toBeLessThan(WHOLE_RESORT.distance * 0.7);
        expect(south.distance).toBeLessThan(WHOLE_RESORT.distance * 0.7);
        expect(viewOf(undefined)).toBe(WHOLE_RESORT);
    });
});

describe('rideView', () => {
    const map = { rides: [{ id: 'a', x: 3, z: -20 }] };

    it('looks closely at the ride, from the height it stands at', () => {
        const view = rideView(map, 'a', 4);
        expect(view).toMatchObject({ x: 3, z: -20 });
        expect(view?.y).toBeGreaterThan(4);
        expect(view?.distance).toBeLessThan(WHOLE_RESORT.distance / 4);
    });

    it('aims short of the ride when something covers the bottom of the screen', () => {
        const plain = rideView(map, 'a');
        const lifted = rideView(map, 'a', 0, true);
        expect(lifted?.z).toBeGreaterThan(plain?.z ?? 0);
    });

    it('has nothing to say about a ride that is not on the map', () => {
        expect(rideView(map, 'b')).toBeUndefined();
    });
});
