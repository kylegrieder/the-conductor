import { type Moment, pathTo, placeOf, lightAt, timeOf, titleOf } from './moment';
import type { Orbit } from './scene/camera';
import type { AppState, Store } from './store';

const SAID_FOR_MS = 2500;
const NOTED_FOR_MS = 12_000;
const PASSED = 'The day in this link has passed, so here is the same view of the park now.';
const UNREACHED = 'The timeline does not reach the time in this link, so here is the park now.';

// Phones have a sheet of their own for sharing, and on a computer a copied link is quicker.
const hasSheet = () =>
    typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;

async function send(url: string, title: string): Promise<'copied' | 'shared' | 'failed'> {
    if (hasSheet()) {
        try {
            await navigator.share({ url, title });
            return 'shared';
        } catch (error) {
            // Closing the sheet is a choice, and not a reason to do something else instead.
            if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
        }
    }
    try {
        await navigator.clipboard.writeText(url);
        return 'copied';
    } catch {
        return 'failed';
    }
}

export function showShare(store: Store<AppState>, orbit: () => Orbit): { stop(): void } {
    const listeners = new AbortController();
    const button = document.querySelector<HTMLButtonElement>('#share');
    const words = button?.querySelector('span');
    if (!button || !words) throw new Error('Missing the share button');
    const label = words.textContent;
    const say = (copied: boolean) => {
        button.classList.toggle('copied', copied);
        words.textContent = copied ? 'Link copied' : label;
    };
    let timer: ReturnType<typeof setTimeout> | undefined;

    const press = async () => {
        const { at, now, film } = store.get();
        const view = orbit();
        const url = new URL(pathTo({ at: at ?? now, view, film }), window.location.origin).href;
        const done = await send(url, titleOf(placeOf(view).name, lightAt(at ?? now)));
        if (done === 'failed') window.prompt('Copy this link to share the moment:', url);
        if (done !== 'copied' || listeners.signal.aborted) return;
        say(true);
        clearTimeout(timer);
        timer = setTimeout(() => say(false), SAID_FOR_MS);
    };
    button.addEventListener('click', () => void press(), { signal: listeners.signal });
    button.hidden = false;
    return {
        stop() {
            listeners.abort();
            clearTimeout(timer);
            say(false);
            button.hidden = true;
        },
    };
}

// The time has to wait for the data, which says how far the timeline reaches.
export function openMoment(
    store: Store<AppState>,
    { at, view, film }: Moment,
    fly: (view: Orbit) => void,
    // Shows a note, and gives back what takes away that note but no later one.
    tell: (note: string) => () => void,
): { stop(): void } {
    let stopUpdates: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
        stopUpdates?.();
        clearTimeout(timer);
    };
    const settle = (state: AppState) => {
        if (at === undefined || !state.snapshot) return;
        stopUpdates?.();
        // By now the visitor may have chosen another time.
        if (state.at !== undefined || state.playing) return;
        const time = timeOf(state, at);
        if (time) return store.set(time);
        timer = setTimeout(tell(at < state.now ? PASSED : UNREACHED), NOTED_FOR_MS);
    };
    // Its address would otherwise bring back this moment however far the visitor has moved on.
    const url = new URL(window.location.href);
    for (const name of ['at', 'from', 'film']) url.searchParams.delete(name);
    window.history.replaceState(null, '', `/${url.search}${url.hash}`);
    store.set({ film });
    // The menu for flying works while the park is still loading.
    if (store.get().flights === 0) fly(view);
    stopUpdates = store.subscribe(settle);
    settle(store.get());
    return { stop };
}
