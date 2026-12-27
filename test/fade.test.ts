import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFade, FADE_MS } from '../page/fade';

describe('a fading bubble', () => {
    const fading = vi.fn();
    const close = vi.fn();

    beforeEach(() => {
        vi.useFakeTimers();
        fading.mockClear();
        close.mockClear();
    });
    afterEach(() => vi.useRealTimers());

    it('closes once its time is up and it has faded', () => {
        createFade(fading, close).start(12_000);
        vi.advanceTimersByTime(12_000);
        expect(fading).toHaveBeenLastCalledWith(true);
        expect(close).not.toHaveBeenCalled();
        vi.advanceTimersByTime(FADE_MS);
        expect(close).toHaveBeenCalledOnce();
    });

    it('keeps the rest of its time after somebody points at it briefly', () => {
        const fade = createFade(fading, close);
        fade.start(12_000);
        vi.advanceTimersByTime(1000);
        fade.hold('pointer', true);
        fade.hold('pointer', false);
        vi.advanceTimersByTime(10_900);
        expect(fading).not.toHaveBeenCalledWith(true);
        vi.advanceTimersByTime(200);
        expect(fading).toHaveBeenLastCalledWith(true);
    });

    it('waits for as long as anything holds it, and a little longer', () => {
        const fade = createFade(fading, close);
        fade.start(12_000);
        fade.hold('pointer', true);
        fade.hold('focus', true);
        vi.advanceTimersByTime(60_000);
        fade.hold('pointer', false);
        vi.advanceTimersByTime(60_000);
        expect(close).not.toHaveBeenCalled();
        fade.hold('focus', false);
        vi.advanceTimersByTime(3000);
        expect(close).not.toHaveBeenCalled();
        vi.advanceTimersByTime(3000);
        expect(close).toHaveBeenCalledOnce();
    });

    it('holds a new fact asked for by somebody still pointing at it', () => {
        const fade = createFade(fading, close);
        fade.hold('pointer', true);
        fade.start(12_000);
        vi.advanceTimersByTime(60_000);
        expect(close).not.toHaveBeenCalled();
    });

    it('comes back when it is pointed at halfway through fading', () => {
        const fade = createFade(fading, close);
        fade.start(12_000);
        vi.advanceTimersByTime(12_000 + FADE_MS / 2);
        fade.hold('pointer', true);
        expect(fading).toHaveBeenLastCalledWith(false);
        vi.advanceTimersByTime(60_000);
        expect(close).not.toHaveBeenCalled();
    });

    it('forgets everything once stopped', () => {
        const fade = createFade(fading, close);
        fade.start(12_000);
        fade.stop();
        fade.hold('focus', false);
        vi.advanceTimersByTime(60_000);
        expect(close).not.toHaveBeenCalled();
    });
});
