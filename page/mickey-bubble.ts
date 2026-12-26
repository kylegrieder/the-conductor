import type { AppState, Store } from './store';
import { createTeller } from './trivia';

function find(selector: string): HTMLElement {
    const found = document.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`Missing ${selector} for Mickey's speech bubble`);
    return found;
}

export function showBubble(store: Store<AppState>): { stop(): void } {
    const mickey = find('#mickey');
    const bubble = find('#bubble');
    const title = find('#bubble-title');
    const fact = find('#bubble-fact');
    const spoken = find('#bubble-spoken');
    const tell = createTeller();
    let told = store.get().facts;

    function show({ telling, facts }: AppState): void {
        // Closing a bubble that holds the focus would drop keyboard visitors at the top of the page.
        if (!telling && bubble.contains(document.activeElement))
            mickey.focus({ preventScroll: true });
        bubble.hidden = !telling;
        mickey.ariaExpanded = String(telling);
        if (facts === told) return;
        told = facts;
        const next = tell();
        title.textContent = next.title;
        fact.textContent = next.fact;
        // Screen readers only announce a change inside a line that is already showing.
        spoken.textContent = `${next.title}: ${next.fact}`;
    }

    const stopUpdates = store.subscribe(show);
    show(store.get());
    return {
        stop() {
            stopUpdates();
            bubble.hidden = true;
            spoken.textContent = '';
        },
    };
}
