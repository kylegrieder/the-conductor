import { describe, expect, it, vi } from 'vitest';

import { createLoop } from '../page/scene/loop';

function browser() {
    const waiting = new Map<number, (at: number) => void>();
    let last = 0;
    return {
        waiting,
        request: (next: (at: number) => void) => {
            waiting.set(++last, next);
            return last;
        },
        cancel: (id: number) => void waiting.delete(id),
        frame(at: number) {
            const due = [...waiting.values()];
            waiting.clear();
            due.forEach((next) => next(at));
        },
    };
}

describe('createLoop', () => {
    it('stops for good and reports once when a frame fails', () => {
        const frames = browser();
        const onError = vi.fn();
        const loop = createLoop(
            () => {
                throw new Error('lost');
            },
            onError,
            frames,
        );
        loop.run(true);
        expect(() => frames.frame(16)).toThrow('The 3D park stopped');
        frames.frame(32);
        expect(onError).toHaveBeenCalledTimes(1);
        expect(frames.waiting.size).toBe(0);
    });

    it('draws nothing while hidden and never runs twice at once', () => {
        const frames = browser();
        const draw = vi.fn();
        const loop = createLoop(draw, vi.fn(), frames);
        loop.run(true);
        loop.run(true);
        frames.frame(16);
        expect(draw).toHaveBeenCalledTimes(1);
        loop.run(false);
        frames.frame(32);
        expect(draw).toHaveBeenCalledTimes(1);
    });
});
