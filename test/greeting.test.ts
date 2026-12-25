import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GREETING_MS, startGreeting } from '../page/greeting';
import { createStore, freshState, type AppState } from '../page/store';

describe('the greeting', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('shows the map credit for at least the five seconds its licence asks for', () => {
        const store = createStore(freshState(0));
        startGreeting(store, () => false);
        vi.advanceTimersByTime(5000);
        expect(store.get().greeted).toBe(false);
        vi.advanceTimersByTime(GREETING_MS - 5000);
        expect(store.get().greeted).toBe(true);
    });

    it('waits for the intro, which covers the credit', () => {
        const store = createStore<AppState>({ ...freshState(0), intro: 'card' });
        startGreeting(store, () => false);
        vi.advanceTimersByTime(GREETING_MS * 2);
        expect(store.get().greeted).toBe(false);
        store.set({ intro: 'none' });
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(true);
    });

    it('starts over when the intro is replayed before it is done', () => {
        const store = createStore(freshState(0));
        startGreeting(store, () => false);
        vi.advanceTimersByTime(GREETING_MS - 1000);
        store.set({ intro: 'card' });
        vi.advanceTimersByTime(GREETING_MS);
        store.set({ intro: 'none' });
        vi.advanceTimersByTime(GREETING_MS - 1);
        expect(store.get().greeted).toBe(false);
        vi.advanceTimersByTime(1);
        expect(store.get().greeted).toBe(true);
    });

    it('waits while a keyboard visitor is on one of its links', () => {
        const store = createStore(freshState(0));
        let focused = true;
        startGreeting(store, () => focused);
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(false);
        focused = false;
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(true);
    });

    it('stops with the park', () => {
        const store = createStore(freshState(0));
        startGreeting(store, () => false).stop();
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(false);
    });
});
