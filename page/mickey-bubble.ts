import { createFade, type Fade } from './fade';
import type { AppState, Store } from './store';
import { createTeller, readingTime } from './trivia';

function find(selector: string): HTMLElement {
    const found = document.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`Missing ${selector} for Mickey's speech bubble`);
    return found;
}

function holdWhileUsed(bubble: HTMLElement, fade: Fade, signal: AbortSignal): void {
    // A finger never hovers, and some browsers never say that it has left.
    const point = (held: boolean) => (event: PointerEvent) => {
        if (event.pointerType !== 'touch') fade.hold('pointer', held);
    };
    bubble.addEventListener('pointerenter', point(true), { signal });
    bubble.addEventListener('pointerleave', point(false), { signal });
    // A button keeps the focus after a click, which says nothing about who is still reading.
    const focus = () => fade.hold('focus', bubble.querySelector(':focus-visible') !== null);
    bubble.addEventListener('focusin', focus, { signal });
    // The focus has only moved on once this event is over.
    bubble.addEventListener('focusout', () => setTimeout(focus), { signal });
}

// It may have been fetched because a fact was asked for, which is then still to be told.
export const toldAlready = ({ telling, facts }: AppState): number | undefined =>
    telling ? undefined : facts;

export function showBubble(store: Store<AppState>): { stop(): void } {
    const mickey = find('#mickey');
    const bubble = find('#bubble');
    const title = find('#bubble-title');
    const fact = find('#bubble-fact');
    const spoken = find('#bubble-spoken');
    const tell = createTeller();
    let told = toldAlready(store.get());
    const listeners = new AbortController();
    const fade = createFade(
        (fading) => bubble.classList.toggle('fading', fading),
        () => store.set({ telling: false }),
    );
    holdWhileUsed(bubble, fade, listeners.signal);

    function show({ telling, facts }: AppState): void {
        // Closing a bubble that holds the focus would drop keyboard visitors at the top of the page.
        if (!telling && bubble.contains(document.activeElement))
            mickey.focus({ preventScroll: true });
        bubble.hidden = !telling;
        mickey.ariaExpanded = String(telling);
        if (!telling) fade.stop();
        if (facts === told) return;
        told = facts;
        const next = tell();
        title.textContent = next.title;
        fact.textContent = next.fact;
        // Screen readers only announce a change inside a line that is already showing.
        spoken.textContent = `${next.title}: ${next.fact}`;
        fade.start(readingTime(next));
    }

    const stopUpdates = store.subscribe(show);
    show(store.get());
    return {
        stop() {
            stopUpdates();
            listeners.abort();
            fade.stop();
            bubble.hidden = true;
            spoken.textContent = '';
        },
    };
}
