import { describe, expect, it, vi } from 'vitest';

import { showLater } from '../page/show-later';
import type { AppState, Store } from '../page/store';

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
const settle = () => new Promise((resolve) => setTimeout(resolve));

function setUp(first: Partial<AppState> = {}) {
    const { store, listeners } = fakeStore(first);
    const stopPart = vi.fn();
    const show = vi.fn(() => ({ stop: stopPart }));
    const load = vi.fn(async () => show);
    const later = showLater(store, 'A panel', ({ panel }) => panel === 'ride', load);
    return { store, listeners, stopPart, show, load, later };
}

describe('a part of the page that is shown later', () => {
    it('is not fetched until it is wanted', async () => {
        const { store, load } = setUp();
        store.set({ telling: true });
        await settle();
        expect(load).not.toHaveBeenCalled();
    });

    it('is fetched and shown once, however often it is opened', async () => {
        const { store, load, show } = setUp();
        store.set({ panel: 'ride' });
        store.set({ telling: true });
        await settle();
        store.set({ panel: undefined });
        store.set({ panel: 'ride' });
        await settle();
        expect(load).toHaveBeenCalledTimes(1);
        expect(show).toHaveBeenCalledExactlyOnceWith(store);
    });

    it('is shown at once if it was wanted before the page got this far', async () => {
        const { show } = setUp({ panel: 'ride' });
        await settle();
        expect(show).toHaveBeenCalledTimes(1);
    });

    it('stops along with the page, even while it is still on its way', async () => {
        const shown = setUp({ panel: 'ride' });
        await settle();
        shown.later.stop();
        expect(shown.stopPart).toHaveBeenCalledTimes(1);
        expect(shown.listeners.size).toBe(0);

        const early = setUp({ panel: 'ride' });
        early.later.stop();
        await settle();
        expect(early.show).not.toHaveBeenCalled();
    });
});
