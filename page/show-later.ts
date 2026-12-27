import { fetchLater } from './scene/fetch-later';
import type { AppState, Store } from './store';

interface Shown {
    stop(): void;
}
type Show = (store: Store<AppState>) => Shown;

// A part of the page that is only downloaded once the visitor first asks for it.
export function showLater(
    store: Store<AppState>,
    name: string,
    isWanted: (state: AppState) => boolean,
    load: () => Promise<Show>,
): Shown {
    let shown: Shown | undefined;
    const part = fetchLater(name, load, () => {
        shown = part.get()?.(store);
    });
    const ask = (state: AppState) => {
        if (!shown && isWanted(state)) part.get();
    };
    const stopAsking = store.subscribe(ask);
    ask(store.get());
    return {
        stop() {
            stopAsking();
            part.stop();
            shown?.stop();
        },
    };
}
