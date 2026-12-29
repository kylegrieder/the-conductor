import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createRandom } from '../page/scene/random';
import { startSound } from '../page/sound';
import { createStore, freshState } from '../page/store';
import { beatLength, notesFor } from '../page/tune';

const player = vi.hoisted(() => ({
    play: vi.fn(async (_wanted: { playing: boolean }) => {}),
    stop: vi.fn(),
}));
vi.mock('../page/band', () => ({ createPlayer: () => player }));

const bars = (average: number) => {
    const random = createRandom(5);
    return Array.from({ length: 256 }, (_, beat) => notesFor(beat, average, random)).flat();
};

describe('the tune', () => {
    it('gets faster and busier with the parks', () => {
        expect(beatLength(40)).toBeLessThan(beatLength(5));
        expect(beatLength(500)).toBe(beatLength(40));
        expect(bars(40).length).toBeGreaterThan(bars(0).length);
    });

    it('stays quiet and within hearing', () => {
        for (const { pitch, volume, length } of bars(30)) {
            expect(pitch).toBeGreaterThan(50);
            expect(pitch).toBeLessThan(1600);
            expect(volume).toBeLessThanOrEqual(0.16);
            expect(length).toBeGreaterThan(0);
        }
    });

    it('keeps a bass note on every fourth beat', () => {
        expect(notesFor(8, 0, () => 0.99).map(({ shape }) => shape)).toEqual(['triangle']);
        expect(notesFor(9, 0, () => 0.99)).toEqual([]);
    });
});

describe('sound left on from another visit', () => {
    const heard = new Map<string, () => void>();
    const activation = { hasBeenActive: false };
    const asked = () => player.play.mock.calls.map(([{ playing }]) => playing);
    const gesture = (type: string) => heard.get(type)?.();

    beforeEach(() => {
        heard.clear();
        player.play.mockClear();
        activation.hasBeenActive = false;
        vi.stubGlobal('navigator', { userActivation: activation });
        vi.stubGlobal('document', {
            hidden: false,
            addEventListener: (type: string, listener: () => void) => heard.set(type, listener),
            removeEventListener: () => {},
        });
    });
    afterEach(() => vi.unstubAllGlobals());

    const start = () => {
        const store = createStore({ ...freshState(0), sound: true });
        startSound(store);
        store.set({ now: 1 });
        return store;
    };

    it('waits for a press or a key, which the browser asks for', () => {
        const store = start();
        gesture('keydown');
        expect(asked()).toEqual([false]);
        activation.hasBeenActive = true;
        gesture('pointerup');
        expect(asked()).toEqual([false, true]);
        expect(store.get().sound).toBe(true);
    });

    it('plays at once where the visitor has already pressed something', () => {
        activation.hasBeenActive = true;
        start();
        expect(asked()).toEqual([true]);
    });
});
