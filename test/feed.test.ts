import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOADING, startFeed } from '../page/feed';
import { createStore, type AppState } from '../page/store';
import { makeSnapshot, NOW } from './snapshot-fixture';

const SECOND = 1000;

const ok = (data: unknown) => ({ status: 200, ok: true, json: async () => data });
const warmingUp = { status: 503, ok: false, json: async () => ({}) };

const request = vi.fn();
const page = Object.assign(new EventTarget(), { hidden: false });
let stop = () => {};

function start() {
    const store = createStore<AppState>({ snapshot: undefined, now: Date.now(), status: LOADING });
    stop = startFeed(store);
    return store;
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function setHidden(hidden: boolean) {
    page.hidden = hidden;
    page.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.stubGlobal('document', page);
    vi.stubGlobal('fetch', request);
    page.hidden = false;
    request.mockReset().mockResolvedValue(ok(makeSnapshot()));
});

afterEach(() => {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('startFeed', () => {
    it('publishes the snapshot and how fresh it is', async () => {
        const store = start();
        await pass(0);
        expect(request).toHaveBeenCalledWith('/api/park', expect.anything());
        expect(store.get()).toMatchObject({
            snapshot: makeSnapshot(),
            now: NOW,
            status: 'Updated just now',
        });
    });

    it('refreshes every 60 seconds', async () => {
        start();
        await pass(59 * SECOND);
        expect(request).toHaveBeenCalledTimes(1);
        await pass(SECOND);
        expect(request).toHaveBeenCalledTimes(2);
    });

    it('moves the clock on every 30 seconds', async () => {
        const store = start();
        request.mockRejectedValue(new Error('offline'));
        await pass(150 * SECOND);
        expect(store.get().now).toBe(NOW + 150 * SECOND);
    });

    it('retries after 15 seconds while the server has no data yet', async () => {
        request.mockResolvedValue(warmingUp);
        const store = start();
        await pass(0);
        expect(store.get().status).toBe('Collecting the first readings. This takes a few seconds.');
        await pass(14 * SECOND);
        expect(request).toHaveBeenCalledTimes(1);
        await pass(SECOND);
        expect(request).toHaveBeenCalledTimes(2);
    });

    it('keeps newer data when a cache answers with older', async () => {
        const store = start();
        await pass(0);
        request.mockResolvedValue(ok(makeSnapshot({ updatedAt: NOW - 600 * SECOND })));
        await pass(60 * SECOND);
        expect(store.get().snapshot?.updatedAt).toBe(NOW);
        expect(store.get().status).toBe('Updated 1 min ago');
    });

    it('says live data is unavailable when the first load fails', async () => {
        request.mockRejectedValue(new Error('offline'));
        const store = start();
        await pass(0);
        const unavailable = 'Live data is unavailable. Trying again shortly.';
        expect(store.get().status).toBe(unavailable);
        await pass(30 * SECOND);
        expect(store.get().status).toBe(unavailable);
    });

    it.each([
        ['a failed request', { status: 500, ok: false, json: async () => ({}) }],
        ['an answer it does not understand', ok({ version: 2 })],
    ])('treats %s as unavailable', async (_name, response) => {
        request.mockResolvedValue(response);
        const store = start();
        await pass(0);
        expect(store.get().snapshot).toBeUndefined();
        expect(store.get().status).toBe('Live data is unavailable. Trying again shortly.');
    });

    it('stops while the tab is hidden and refreshes when it returns', async () => {
        const store = start();
        await pass(0);
        setHidden(true);
        await pass(600 * SECOND);
        expect(request).toHaveBeenCalledTimes(1);
        vi.setSystemTime(NOW + 1200 * SECOND);
        request.mockReturnValue(new Promise(() => {}));
        setHidden(false);
        expect(store.get().status).toBe('Data from 20 min ago');
        expect(request).toHaveBeenCalledTimes(2);
    });

    it('does nothing more once stopped', async () => {
        const store = start();
        stop();
        await pass(600 * SECOND);
        setHidden(false);
        expect(request).toHaveBeenCalledTimes(1);
        expect(store.get().status).toBe(LOADING);
    });
});
