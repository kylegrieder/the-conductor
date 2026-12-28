import type {
    GuideEvent,
    GuidePlan,
    GuideQuestion,
    SceneAction,
    StopReason,
} from '../shared/guide';
import { plainAnswer, type Example } from './plain-answers';
import { NO_ROUTE, type AppState, type Store } from './store';
import { choose, rangeOf } from './timeline';

export const STOP_WORDS: Readonly<Record<StopReason, string>> = {
    off_topic: 'I only know Disney. Ask me about the parks, the films or the characters.',
    visitor_limit: "You've asked a lot today, so I need a rest. The examples below still work.",
    busy: "I'm still busy with another answer. Try again in a few seconds.",
    budget_spent: "I've used up my budget for now. The examples below still work.",
    unavailable: 'Something went wrong on my side. Please try again.',
    unchecked: "I couldn't confirm you're human, so I didn't send that. Please ask again.",
};

// One question and its answer, as shown in the log.
export interface Entry {
    step(detail: string): void;
    text(delta: string): void;
    plan(plan: GuidePlan): void;
    finish(note?: string): void;
    plain(answer: string): void;
}

export interface ConversationOptions {
    readonly store: Store<AppState>;
    addEntry(question: string): Entry;
    ask(question: GuideQuestion, signal: AbortSignal): AsyncIterable<GuideEvent>;
    setBusy(busy: boolean): void;
    pause(ms: number): Promise<void>;
}

export interface Conversation {
    ask(question: string): Promise<void>;
    example(which: Example, question: string): Promise<void>;
    cancel(): void;
}

function changeFor(state: AppState, action: SceneAction): Partial<AppState> {
    switch (action.kind) {
        case 'fly':
            return {
                ride: action.ride,
                park: undefined,
                area: undefined,
                flights: state.flights + 1,
            };
        case 'time':
            // Keeps the moment on the timeline, and treats the present as following along.
            return choose(rangeOf(state.snapshot, state.now), action.at);
        case 'route':
            return { route: action.rides };
    }
}

// Asking again soon would fail the same way, so the page answers the examples itself.
const OUT_OF_REACH: readonly StopReason[] = ['visitor_limit', 'budget_spent', 'unavailable'];
// The server needs a moment to notice that this visitor cancelled their last question.
const RETRIES = 6;
const RETRY_MS = 1200;

function show(store: Store<AppState>, entry: Entry, event: GuideEvent): void {
    if (event.type === 'step') entry.step(event.detail);
    if (event.type === 'text') entry.text(event.delta);
    if (event.type === 'plan') entry.plan(event.plan);
    if (event.type === 'scene') store.set(changeFor(store.get(), event.action));
}

export function createConversation(options: ConversationOptions): Conversation {
    const { store, addEntry } = options;
    const setBusy = (busy: boolean) => {
        options.setBusy(busy);
        store.set({ asking: busy });
    };
    let current: { readonly abort: AbortController; readonly entry: Entry } | undefined;
    let limited = false;
    let unchecked = 0;

    function cancel(): void {
        if (!current) return;
        const { abort, entry } = current;
        current = undefined;
        abort.abort();
        entry.finish('Stopped.');
        setBusy(false);
    }

    function start(question: string): Entry {
        cancel();
        store.set({ route: NO_ROUTE });
        return addEntry(question);
    }

    async function* patiently(question: GuideQuestion, signal: AbortSignal, replaced: boolean) {
        for (let left = replaced ? RETRIES : 0; ; left--) {
            let again = false;
            for await (const event of options.ask(question, signal)) {
                again = event.type === 'stopped' && event.reason === 'busy' && left > 0;
                if (!again) yield event;
            }
            if (!again || signal.aborted) return;
            await options.pause(RETRY_MS);
        }
    }

    async function send(typed: string): Promise<void> {
        const question = typed.trim();
        if (!question) return;
        const replaced = current !== undefined;
        const entry = start(question);
        const abort = new AbortController();
        current = { abort, entry };
        setBusy(true);
        const { at, now } = store.get();
        let note: string | undefined;
        for await (const event of patiently(
            { question, viewingAt: at ?? now },
            abort.signal,
            replaced,
        )) {
            if (abort.signal.aborted) return;
            show(store, entry, event);
            if (event.type === 'done') {
                limited = false;
                unchecked = 0;
            }
            if (event.type !== 'stopped') continue;
            note = STOP_WORDS[event.reason];
            unchecked = event.reason === 'unchecked' ? unchecked + 1 : 0;
            // A network that blocks the check fails it every time, unlike a visitor who missed it.
            limited = OUT_OF_REACH.includes(event.reason) || unchecked > 1;
        }
        if (abort.signal.aborted) return;
        current = undefined;
        entry.finish(note);
        setBusy(false);
    }

    return {
        ask: send,
        cancel,
        async example(which, question) {
            if (!limited) return send(question);
            const { snapshot, now } = store.get();
            start(question).plain(plainAnswer(which, snapshot, now));
        },
    };
}
