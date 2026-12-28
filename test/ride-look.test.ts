import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createRideLook } from '../page/scene/ride-look';

const pointer = (type: string, pointerType: string, clientX: number, clientY: number) =>
    Object.assign(new Event(type), { pointerId: 1, pointerType, clientX, clientY });

describe('looking around on a ride', () => {
    beforeEach(() => vi.stubGlobal('window', new EventTarget()));
    afterEach(() => vi.unstubAllGlobals());

    function drag(pointerType: string) {
        const canvas = new EventTarget();
        const { signal } = new AbortController();
        const look = createRideLook(canvas as HTMLCanvasElement, () => true, signal);
        canvas.dispatchEvent(pointer('pointerdown', pointerType, 100, 100));
        canvas.dispatchEvent(pointer('pointermove', pointerType, 150, 80));
        return look.move(0);
    }

    it('pulls the view along under a finger', () => {
        const { turn, tilt } = drag('touch');
        expect(turn).toBeGreaterThan(0);
        expect(tilt).toBeLessThan(0);
    });

    it('turns the head the way that a mouse moves', () => {
        const { turn, tilt } = drag('mouse');
        expect(turn).toBeLessThan(0);
        expect(tilt).toBeGreaterThan(0);
    });
});
