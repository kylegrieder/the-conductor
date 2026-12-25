import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GREETING_MS, startGreeting } from '../page/greeting';
import { createStore, freshState, type AppState } from '../page/store';

describe('the greeting', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('shows the map credit for at least the five seconds its licence asks for', () => {
        const store = createStore(freshState(0));
        startGreeting(store);
        vi.advanceTimersByTime(5000);
        expect(store.get().greeted).toBe(false);
        vi.advanceTimersByTime(GREETING_MS - 5000);
        expect(store.get().greeted).toBe(true);
    });

    it('waits for the intro, which covers the credit', () => {
        const store = createStore<AppState>({ ...freshState(0), intro: 'card' });
        startGreeting(store);
        vi.advanceTimersByTime(GREETING_MS * 2);
        expect(store.get().greeted).toBe(false);
        store.set({ intro: 'none' });
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(true);
    });

    it('starts over when the intro is replayed before it is done', () => {
        const store = createStore(freshState(0));
        startGreeting(store);
        vi.advanceTimersByTime(GREETING_MS - 1000);
        store.set({ intro: 'card' });
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(false);
    });

    it('stops with the park', () => {
        const store = createStore(freshState(0));
        startGreeting(store).stop();
        vi.advanceTimersByTime(GREETING_MS);
        expect(store.get().greeted).toBe(false);
    });
});
