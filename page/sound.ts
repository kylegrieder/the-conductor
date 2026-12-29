import { parkNow } from '../shared/park-now';
import { createPlayer } from './band';
import type { AppState, Store } from './store';

export function startSound(store: Store<AppState>): () => void {
    const player = createPlayer(async () => {
        const { createTune, MAIN_STREET } = await import('./songs');
        return createTune(MAIN_STREET);
    });

    async function listen({ snapshot, now, at, sound }: AppState): Promise<void> {
        const { average, rain } = parkNow(snapshot, now, at);
        try {
            await player.play({ playing: sound && !document.hidden, average, rain });
        } catch (error) {
            store.set({ sound: false });
            throw new Error('The sound could not start', { cause: error });
        }
    }

    const update = (state: AppState) => void listen(state);
    const onHide = () => update(store.get());
    document.addEventListener('visibilitychange', onHide);
    const stopUpdates = store.subscribe(update);
    return () => {
        document.removeEventListener('visibilitychange', onHide);
        stopUpdates();
        player.stop();
    };
}
