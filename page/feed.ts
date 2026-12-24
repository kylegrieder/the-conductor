import type { ParkSnapshot } from '../shared/contract';
import { freshness } from '../shared/ride-rows';
import type { AppState, Store } from './store';

// Matches the status line in index.html, so nothing changes before the first answer.
export const LOADING = 'Loading the latest waits.';

const REFRESH_MS = 60_000;
const RETRY_EMPTY_MS = 15_000;
const TICK_MS = 30_000;
const TIMEOUT_MS = 20_000;
const COLLECTING = 'Collecting the first readings. This takes a few seconds.';
const UNAVAILABLE = 'Live data is unavailable. Trying again shortly.';

function isSnapshot(value: unknown): value is ParkSnapshot {
    if (typeof value !== 'object' || value === null) return false;
    const data = value as Partial<ParkSnapshot>;
    return (
        data.version === 1 &&
        Number.isFinite(data.updatedAt) &&
        Array.isArray(data.rides) &&
        Array.isArray(data.forecast)
    );
}

function showNow(store: Store<AppState>, snapshot = store.get().snapshot): void {
    const now = Date.now();
    store.set(snapshot ? { snapshot, now, status: freshness(snapshot.updatedAt, now) } : { now });
}

// Returns how long to wait before asking again.
async function refresh(store: Store<AppState>): Promise<number> {
    try {
        const response = await fetch('/api/park', { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (response.status === 503) {
            if (!store.get().snapshot) store.set({ status: COLLECTING });
            return RETRY_EMPTY_MS;
        }
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        const data: unknown = await response.json();
        if (!isSnapshot(data)) throw new Error('Unexpected response');
        const shown = store.get().snapshot;
        // A cache can answer with an older copy than the one already shown.
        showNow(store, !shown || data.updatedAt >= shown.updatedAt ? data : shown);
    } catch {
        // The current data stays, and its freshness line shows how old it is.
        if (!store.get().snapshot) store.set({ status: UNAVAILABLE });
    }
    return REFRESH_MS;
}

export function startFeed(store: Store<AppState>): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let loading = false;
    let stopped = false;
    // A request still in flight when the feed stops must not write its answer.
    const guarded: Store<AppState> = {
        ...store,
        set: (change) => {
            if (!stopped) store.set(change);
        },
    };

    async function load(): Promise<void> {
        if (loading || stopped) return;
        loading = true;
        clearTimeout(timer);
        const delay = await refresh(guarded);
        loading = false;
        if (!document.hidden && !stopped) timer = setTimeout(() => void load(), delay);
    }

    function onVisibility(): void {
        if (document.hidden) {
            clearTimeout(timer);
            return;
        }
        showNow(store);
        void load();
    }

    document.addEventListener('visibilitychange', onVisibility);
    const ticker = setInterval(() => showNow(store), TICK_MS);
    void load();

    return () => {
        stopped = true;
        clearTimeout(timer);
        clearInterval(ticker);
        document.removeEventListener('visibilitychange', onVisibility);
    };
}
