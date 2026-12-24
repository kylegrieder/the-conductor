import { NO_ROUTE, type AppState, type Store } from './store';

export type Button = 'dl' | 'dca' | 'film' | 'sound' | 'intro' | 'skip' | 'ask' | 'hood' | 'ride';

// The page moves focus here, not the visitor, so no ring should appear until they press a key.
const QUIETLY = { preventScroll: true, focusVisible: false };
const SEEN = 'conductor:intro-seen';
const UNFLOWN = { ride: undefined, route: NO_ROUTE };

export function press(state: AppState, button: Button): Partial<AppState> {
    switch (button) {
        case 'dl':
        case 'dca':
            return {
                ...UNFLOWN,
                park: state.park === button ? undefined : button,
                ...(state.panel === 'ride' && { panel: undefined }),
            };
        case 'film':
            return { film: !state.film };
        case 'sound':
            return { sound: !state.sound };
        case 'intro':
            return {
                ...UNFLOWN,
                intro: 'card',
                panel: undefined,
                park: undefined,
                film: false,
                at: undefined,
                playing: undefined,
            };
        case 'skip':
            return { intro: 'none' };
        case 'ask':
            return state.panel === 'ask' ? { panel: undefined, route: NO_ROUTE } : { panel: 'ask' };
        case 'hood':
            return state.panel === 'hood'
                ? { panel: undefined }
                : { ...UNFLOWN, panel: 'hood', park: undefined, intro: 'none' };
        case 'ride':
            return { panel: undefined };
    }
}

export function chooseRide(state: AppState, ride: string): Partial<AppState> {
    if (state.panel === 'ride' && state.ride === ride) return press(state, 'ride');
    return { ...UNFLOWN, panel: 'ride', ride, park: undefined, flights: state.flights + 1 };
}

export const startsWithIntro = (seen: boolean, calm: boolean): boolean => !seen && !calm;

// Browsers that block storage throw here, and simply show the intro each time.
function seenBefore(): boolean {
    try {
        const seen = localStorage.getItem(SEEN) !== null;
        localStorage.setItem(SEEN, 'yes');
        return seen;
    } catch {
        return false;
    }
}

const isOn = (state: AppState, button: Button): boolean =>
    button === state.park ||
    button === state.panel ||
    (button === 'film' && state.film) ||
    (button === 'sound' && state.sound);

const openerOf = (buttons: readonly HTMLButtonElement[], panel: string) =>
    buttons.find((node) => node.getAttribute('aria-controls') === panel);

function listen(store: Store<AppState>, signal: AbortSignal): readonly HTMLButtonElement[] {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-press]')];
    for (const node of buttons) {
        const button = node.dataset.press as Button;
        node.addEventListener('click', () => store.set(press(store.get(), button)), { signal });
    }
    const escape = ({ key }: KeyboardEvent) => {
        const { intro, panel } = store.get();
        if (key !== 'Escape') return;
        if (intro !== 'none') return store.set(press(store.get(), 'skip'));
        if (panel === undefined) return;
        store.set(press(store.get(), panel));
        openerOf(buttons, panel)?.focus();
    };
    document.addEventListener('keydown', escape, { signal });
    return buttons;
}

export function showControls(store: Store<AppState>, calm: boolean): { stop(): void } {
    const listeners = new AbortController();
    const buttons = listen(store, listeners.signal);
    const card = document.querySelector<HTMLElement>('#card');
    const skip = document.querySelector<HTMLElement>('#skip');
    const replay = buttons.find((node) => node.dataset.press === 'intro');
    const panels = [...document.querySelectorAll('#ask, #hood')];
    if (replay) replay.hidden = calm;

    let wasPlaying = false;

    function show(state: AppState): void {
        const playing = state.intro !== 'none';
        // Hiding a focused button drops keyboard visitors at the top of the page.
        if (!playing && document.activeElement === skip) replay?.focus(QUIETLY);
        // The panel's own close button disappears with it, taking the focus along.
        const left = panels.find((panel) => panel.contains(document.activeElement));
        if (left && left.id !== state.panel) openerOf(buttons, left.id)?.focus();
        document.body.classList.toggle('intro', playing);
        if (card) card.hidden = state.intro !== 'card';
        if (skip) skip.hidden = !playing;
        if (playing && !wasPlaying) skip?.focus(QUIETLY);
        wasPlaying = playing;
        for (const node of buttons) {
            if (!node.hasAttribute('aria-pressed')) continue;
            node.ariaPressed = String(isOn(state, node.dataset.press as Button));
        }
    }

    const stopUpdates = store.subscribe(show);
    if (startsWithIntro(seenBefore(), calm)) store.set({ intro: 'card' });
    show(store.get());
    return {
        stop() {
            listeners.abort();
            store.set({
                intro: 'none',
                film: false,
                sound: false,
                at: undefined,
                playing: undefined,
                panel: undefined,
                ...UNFLOWN,
            });
            stopUpdates();
        },
    };
}
