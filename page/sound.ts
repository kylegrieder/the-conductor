import { parkNow } from '../shared/park-now';
import { createPlayer } from './band';
import type { AppState, Store } from './store';

// A touch counts only as it lifts, and some assistive technology sends nothing but a click.
const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'click'] as const;

export function startSound(store: Store<AppState>): () => void {
    const player = createPlayer(async () => {
        const { createTune, MAIN_STREET } = await import('./songs');
        return createTune(MAIN_STREET);
    });
    const gestures = new AbortController();
    // Browsers refuse audio before a press or a key, so sound left on waits for one.
    let woken = navigator.userActivation?.hasBeenActive === true;

    async function listen({ snapshot, now, at, sound }: AppState): Promise<void> {
        const { average, rain } = parkNow(snapshot, now, at);
        try {
            const playing = woken && sound && !document.hidden;
            await player.play({ playing, average, rain });
        } catch (error) {
            store.set({ sound: false });
            throw new Error('The sound could not start', { cause: error });
        }
    }

    const update = (state: AppState) => void listen(state);
    const onHide = () => update(store.get());
    const wake = () => {
        // Escape is a key that the browser does not count.
        if (navigator.userActivation?.hasBeenActive === false) return;
        woken = true;
        gestures.abort();
        update(store.get());
    };
    if (!woken) {
        const options = { capture: true, signal: gestures.signal };
        for (const type of GESTURES) document.addEventListener(type, wake, options);
    }
    document.addEventListener('visibilitychange', onHide);
    const stopUpdates = store.subscribe(update);
    return () => {
        gestures.abort();
        document.removeEventListener('visibilitychange', onHide);
        stopUpdates();
        player.stop();
    };
}
