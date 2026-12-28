import type { AppState, Store } from './store';

// OpenStreetMap asks for its credit to stay up for five seconds before it is folded away.
export const GREETING_MS = 10_000;

export function startGreeting(
    store: Store<AppState>,
    // Folding away a link that has the focus would drop keyboard visitors at the top of the page.
    inUse: () => boolean,
): { stop(): void } {
    let timer: ReturnType<typeof setTimeout> | undefined;

    function finish(): void {
        if (inUse()) timer = setTimeout(finish, GREETING_MS);
        else store.set({ greeted: true, details: false });
    }

    function update({ intro, greeted }: AppState): void {
        if (greeted || intro !== 'none') {
            clearTimeout(timer);
            timer = undefined;
            return;
        }
        timer ??= setTimeout(finish, GREETING_MS);
    }

    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        stop() {
            clearTimeout(timer);
            stopUpdates();
        },
    };
}
