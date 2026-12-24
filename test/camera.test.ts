import { describe, expect, it } from 'vitest';

import {
    drifted,
    fitted,
    listenForMoves,
    moved,
    WHOLE_RESORT,
    type Move,
    type Orbit,
} from '../page/scene/camera';

const repeat = (move: Move, times: number) =>
    Array<Move>(times)
        .fill(move)
        .reduce<Orbit>((orbit, next) => moved(orbit, next), WHOLE_RESORT);

describe('moved', () => {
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
    function pointer(type: string, x: number, button = 0): Event {
        const details = { pointerId: 1, clientX: x, clientY: 0, button };
        return Object.assign(new Event(type), details);
    }
    function listen() {
        const target = Object.assign(new EventTarget(), { setPointerCapture: () => undefined });
        const moves: Move[] = [];
        listenForMoves(target as unknown as HTMLElement, (move) => moves.push(move));
        return { target, moves };
    }

    it('follows a drag', () => {
        const { target, moves } = listen();
        target.dispatchEvent(pointer('pointerdown', 0));
        target.dispatchEvent(pointer('pointermove', 5));
        expect(moves).toEqual([{ kind: 'drag', dx: 5, dy: 0 }]);
    });

    it('ignores the right mouse button', () => {
        const { target, moves } = listen();
        target.dispatchEvent(pointer('pointerdown', 0, 2));
        target.dispatchEvent(pointer('pointermove', 5));
        expect(moves).toEqual([]);
    });

    it('lets go when the browser takes the pointer away', () => {
        const { target, moves } = listen();
        target.dispatchEvent(pointer('pointerdown', 0));
        target.dispatchEvent(pointer('lostpointercapture', 0));
        target.dispatchEvent(pointer('pointermove', 5));
        expect(moves).toEqual([]);
    });
});
