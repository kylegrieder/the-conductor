import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { chooseRide, press } from '../page/controls';
import { toldAlready } from '../page/mickey-bubble';
import { askMickey, MICKEYS_FACTS, RIDE_DETAILS, RIDING_BAR, showLater } from '../page/show-later';
import { freshState, type AppState, type Store } from '../page/store';

function fakeStore(first: Partial<AppState> = {}) {
    let state = first as AppState;
    const listeners = new Set<(state: AppState) => void>();
    const store = {
        get: () => state,
        set(change: Partial<AppState>) {
            state = { ...state, ...change };
            listeners.forEach((listener) => listener(state));
        },
        subscribe(listener: (state: AppState) => void) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    } as unknown as Store<AppState>;
    return { store, listeners };
}

function setUp(first: Partial<AppState> = {}) {
    const { store, listeners } = fakeStore(first);
    const stopPart = vi.fn();
    const show = vi.fn(() => ({ stop: stopPart }));
    const load = vi.fn(async () => show);
    const tell = vi.fn();
    const later = showLater(store, { ...RIDE_DETAILS, load }, tell);
    return { store, listeners, stopPart, show, load, tell, later };
}

describe('a part of the page that is shown later', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
    afterEach(() => vi.useRealTimers());

    it('is fetched at once when it is wanted, and otherwise once the park has arrived', async () => {
        const wanted = setUp();
        expect(wanted.load).not.toHaveBeenCalled();
        wanted.store.set({ panel: 'ride' });
        expect(wanted.load).toHaveBeenCalledTimes(1);

        const unasked = setUp();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(unasked.show).toHaveBeenCalledTimes(1);
    });

    it('lets a guest off again if the bar with the way off does not arrive', async () => {
        const { store } = fakeStore({ bare: false });
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const load = vi.fn(async () => Promise.reject(new Error('offline')));
        showLater(store, { ...RIDING_BAR, load }, vi.fn());
        store.set({ bare: true, riding: 'monorail' });
        await vi.advanceTimersByTimeAsync(0);
        expect(store.get()).toMatchObject({ bare: false, riding: undefined });
    });

    it('waits to be opened, however long that takes, if most visitors never open it', async () => {
        const { store } = fakeStore({ panel: undefined });
        const show = vi.fn(() => ({ stop: vi.fn() }));
        const load = vi.fn(async () => show);
        const part = askMickey(Promise.resolve({ open: true }), false);
        showLater(store, { ...part, load }, vi.fn());
        await vi.advanceTimersByTimeAsync(600_000);
        expect(load).not.toHaveBeenCalled();
        store.set({ panel: 'ask' });
        await vi.advanceTimersByTimeAsync(0);
        expect(show).toHaveBeenCalledTimes(1);
    });

    it('is fetched and shown once, however often it is opened', async () => {
        const { store, load, show } = setUp();
        store.set({ panel: 'ride' });
        store.set({ telling: true });
        await vi.advanceTimersByTimeAsync(10_000);
        store.set({ panel: undefined });
        store.set({ panel: 'ride' });
        await vi.advanceTimersByTimeAsync(0);
        expect(load).toHaveBeenCalledTimes(1);
        expect(show).toHaveBeenCalledExactlyOnceWith(store);
    });

    it('is shown at once if it was wanted before the page got this far', async () => {
        const { show } = setUp({ panel: 'ride' });
        await vi.advanceTimersByTimeAsync(0);
        expect(show).toHaveBeenCalledTimes(1);
    });

    it('says so when it cannot be fetched, and tries again at the next press', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const { store, load, show, tell } = setUp();
        load.mockRejectedValueOnce(new Error('offline'));
        store.set({ panel: 'ride' });
        await vi.advanceTimersByTimeAsync(0);
        expect(tell).toHaveBeenLastCalledWith(expect.stringContaining('try again'));
        expect(store.get().panel).toBeUndefined();
        store.set({ panel: 'ride' });
        await vi.advanceTimersByTimeAsync(0);
        expect(show).toHaveBeenCalledTimes(1);
        expect(tell).toHaveBeenLastCalledWith('');
        warn.mockRestore();
    });

    it('keeps quiet about a failure that nobody was waiting for', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const { store, load, tell } = setUp({ panel: 'ask' });
        load.mockRejectedValueOnce(new Error('offline'));
        await vi.advanceTimersByTimeAsync(10_000);
        expect(tell).not.toHaveBeenCalled();
        expect(store.get().panel).toBe('ask');
        warn.mockRestore();
    });

    it('stops along with the page, even while it is still on its way', async () => {
        const shown = setUp({ panel: 'ride' });
        await vi.advanceTimersByTimeAsync(0);
        shown.later.stop();
        expect(shown.stopPart).toHaveBeenCalledTimes(1);
        expect(shown.listeners.size).toBe(0);

        const early = setUp({ panel: 'ride' });
        early.later.stop();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(early.show).not.toHaveBeenCalled();
    });
});

describe('what the visitor asks for', () => {
    const state = freshState(0);

    it('opens a ride and a fact from the buttons that the page has', () => {
        expect(RIDE_DETAILS.isWanted({ ...state, ...chooseRide(state, 'x') })).toBe(true);
        expect(MICKEYS_FACTS.isWanted({ ...state, ...press(state, 'fact') })).toBe(true);
        for (const part of [RIDE_DETAILS, MICKEYS_FACTS]) expect(part.isWanted(state)).toBe(false);
    });

    it('still tells the fact that Mickey was fetched for', () => {
        expect(toldAlready({ ...state, ...press(state, 'fact') })).toBeUndefined();
        expect(toldAlready({ ...state, facts: 3 })).toBe(3);
    });
});
