import type { AppState, Store } from './store';
import { createTeller, readingTime } from './trivia';

const [FADE_MS, LINGER_MS] = [600, 4000];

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
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listeners = new AbortController();
    const { signal } = listeners;

    function closeAfter(wait: number): void {
        clearTimeout(timer);
        bubble.classList.remove('fading');
        timer = setTimeout(() => {
            bubble.classList.add('fading');
            timer = setTimeout(() => store.set({ telling: false }), FADE_MS);
        }, wait);
    }

    // Nobody loses a fact they are pointing at, or a button they are about to press.
    function hold(): void {
        clearTimeout(timer);
        bubble.classList.remove('fading');
    }

    function release(): void {
        if (bubble.matches(':hover, :focus-within')) return;
        if (!bubble.hidden) closeAfter(LINGER_MS);
    }

    for (const event of ['pointerenter', 'focusin']) {
        bubble.addEventListener(event, hold, { signal });
    }
    bubble.addEventListener('pointerleave', release, { signal });
    // The focus has only moved on once this event is over.
    bubble.addEventListener('focusout', () => setTimeout(release), { signal });

    function show({ telling, facts }: AppState): void {
        // Closing a bubble that holds the focus would drop keyboard visitors at the top of the page.
        if (!telling && bubble.contains(document.activeElement))
            mickey.focus({ preventScroll: true });
        bubble.hidden = !telling;
        mickey.ariaExpanded = String(telling);
        if (!telling) clearTimeout(timer);
        if (facts === told) return;
        told = facts;
        const next = tell();
        title.textContent = next.title;
        fact.textContent = next.fact;
        // Screen readers only announce a change inside a line that is already showing.
        spoken.textContent = `${next.title}: ${next.fact}`;
        // Somebody who asked for another is still pointing at the bubble, but has a new one to read.
        closeAfter(readingTime(next));
    }

    const stopUpdates = store.subscribe(show);
    show(store.get());
    return {
        stop() {
            stopUpdates();
            listeners.abort();
            clearTimeout(timer);
            bubble.hidden = true;
            spoken.textContent = '';
        },
    };
}
