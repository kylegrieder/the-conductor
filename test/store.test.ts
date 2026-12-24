import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../page/store';

describe('createStore', () => {
    it('tells listeners about a change', () => {
        const store = createStore({ count: 0, name: 'park' });
        const listener = vi.fn();
        store.subscribe(listener);
        store.set({ count: 1 });
        expect(listener).toHaveBeenCalledExactlyOnceWith({ count: 1, name: 'park' });
        expect(store.get()).toEqual({ count: 1, name: 'park' });
    });

    it('stays quiet when nothing changed', () => {
        const store = createStore({ count: 0, name: 'park' });
        const listener = vi.fn();
        store.subscribe(listener);
        store.set({ count: 0 });
        store.set({});
        expect(listener).not.toHaveBeenCalled();
    });

    it('stops telling a listener that left', () => {
        const store = createStore({ count: 0 });
        const listener = vi.fn();
        const leave = store.subscribe(listener);
        leave();
        store.set({ count: 1 });
        expect(listener).not.toHaveBeenCalled();
    });
});
