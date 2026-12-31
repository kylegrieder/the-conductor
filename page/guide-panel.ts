import { LONGEST_QUESTION, type GuideStatus } from '../shared/guide';
import { createAsk, loadStatus } from './guide-client';
import { createConversation, type Conversation } from './guide-conversation';
import { createLog } from './guide-entry';
import type { Example } from './plain-answers';
import { sheetRoom } from './sheet-room';
import type { AppState, Store } from './store';
import { createTurnstile } from './turnstile';

function find<T extends Element>(selector: string, kind: new () => T): T {
    const found = document.querySelector(selector);
    if (!(found instanceof kind)) throw new Error(`Missing element ${selector}`);
    return found;
}

interface Parts {
    readonly panel: HTMLElement;
    readonly opener: HTMLElement;
    readonly form: HTMLFormElement;
    readonly input: HTMLInputElement;
    readonly send: HTMLButtonElement;
}

const findParts = (): Parts => ({
    panel: find('#ask', HTMLElement),
    opener: find('#controls [data-press=ask]', HTMLElement),
    form: find('#ask-form', HTMLFormElement),
    input: find('#ask-input', HTMLInputElement),
    send: find('#ask-send', HTMLButtonElement),
});

function listen(parts: Parts, conversation: Conversation, signal: AbortSignal): void {
    const { panel, form, input, send } = parts;
    const submit = () => {
        void conversation.ask(input.value);
        input.value = '';
    };
    form.addEventListener(
        'submit',
        (event) => {
            event.preventDefault();
            if (send.dataset.busy) conversation.cancel();
            else submit();
        },
        { signal },
    );
    // Enter asks a new question even while the button reads Stop.
    input.addEventListener(
        'keydown',
        (event) => {
            if (event.key !== 'Enter' || event.isComposing || !input.value.trim()) return;
            event.preventDefault();
            submit();
        },
        { signal },
    );
    for (const chip of panel.querySelectorAll<HTMLButtonElement>('button[data-example]')) {
        const which = chip.dataset.example as Example;
        const press = () => void conversation.example(which, chip.textContent.trim());
        chip.addEventListener('click', press, { signal });
    }
}

function watchKeyboard(signal: AbortSignal): void {
    // On the whole page, because Mickey stands on top of the sheet.
    const { style } = document.documentElement;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const fit = () => {
        const { covered, room } = sheetRoom(window.innerHeight, viewport);
        style.setProperty('--covered', `${covered}px`);
        style.setProperty('--room', `${room}px`);
    };
    viewport.addEventListener('resize', fit, { signal });
    viewport.addEventListener('scroll', fit, { signal });
    fit();
}

function tokenSource({ siteKey }: GuideStatus): (signal: AbortSignal) => Promise<string> {
    const line = find('#ask-prompt', HTMLElement);
    const prompt = (needed: boolean) => {
        line.textContent = needed ? 'Tick the box so Claude can answer.' : '';
    };
    if (siteKey) return createTurnstile(find('#ask-check', HTMLElement), siteKey, prompt);
    return () => Promise.reject(new Error('There is no key for the human check'));
}

export function showGuide(store: Store<AppState>, calm: boolean): { stop(): void } {
    const parts = findParts();
    const { panel, opener, input, send } = parts;
    const log = find('#ask-log', HTMLElement);
    const said = find('#ask-said', HTMLElement);
    const listeners = new AbortController();
    const { signal } = listeners;
    const askerFor = (status: GuideStatus) =>
        createAsk(status.askUrl ?? '/api/ask', tokenSource(status));
    let ask = askerFor({ open: false });
    const conversation = createConversation({
        store,
        addEntry: createLog({ log, said, calm }),
        ask: (question, stop) => ask(question, stop),
        pause: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        setBusy(busy) {
            send.textContent = busy ? 'Stop' : 'Ask';
            send.dataset.busy = busy ? 'yes' : '';
        },
    });
    const show = ({ panel: open, intro }: AppState) => {
        panel.hidden = open !== 'ask';
        if (panel.hidden || intro !== 'none') conversation.cancel();
    };

    input.maxLength = LONGEST_QUESTION;
    listen(parts, conversation, signal);
    watchKeyboard(signal);
    const stopUpdates = store.subscribe(show);
    show(store.get());
    void loadStatus().then((status) => {
        if (signal.aborted) return;
        find('#card-ask', HTMLElement).hidden = !status.open;
        if (!status.open) return;
        ask = askerFor(status);
        opener.hidden = false;
    });
    return {
        stop() {
            listeners.abort();
            stopUpdates();
            conversation.cancel();
            panel.hidden = opener.hidden = true;
        },
    };
}
