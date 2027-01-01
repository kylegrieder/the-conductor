import { CHANGE_LOG, type Change } from './change-log';
import type { AppState, Store } from './store';

const TIMEOUT_MS = 20_000;
const PULL_REQUESTS = 'https://github.com/kylegrieder/the-conductor/pull/';
// The days are already Anaheim's, so nothing may move them to another.
const dayName = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

interface Day {
    readonly name: string;
    readonly changes: readonly Change[];
}

export const daysOf = (changes: readonly Change[]): readonly Day[] =>
    [...Map.groupBy(changes, ({ day }) => day)]
        .sort(([a], [b]) => (a < b ? 1 : -1))
        .map(([day, those]) => ({ name: dayName.format(new Date(day)), changes: those }));

function dayBlock({ name, changes }: Day): readonly HTMLElement[] {
    const [heading, list] = [document.createElement('h3'), document.createElement('ul')];
    heading.textContent = name;
    for (const { number, title } of changes) {
        const [item, link] = [document.createElement('li'), document.createElement('a')];
        link.href = `${PULL_REQUESTS}${number}`;
        link.textContent = title;
        item.append(link);
        list.append(item);
    }
    return [heading, list];
}

async function fetchChanges(): Promise<readonly Change[] | undefined> {
    try {
        const reply = await fetch(`/${CHANGE_LOG}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!reply.ok) throw new Error(`The change log answered ${reply.status}`);
        return (await reply.json()) as readonly Change[];
    } catch (error) {
        console.warn('The change log did not arrive', error);
        return undefined;
    }
}

// Reopening the panel joins the request under way, or a late failure could wipe out its answer.
export function oneAtATime<T>(ask: () => Promise<T>): () => Promise<T> {
    let asking: Promise<T> | undefined;
    return () =>
        (asking ??= ask().finally(() => {
            asking = undefined;
        }));
}

export function showChanges(store: Store<AppState>): { stop(): void } {
    const panel = document.querySelector<HTMLElement>('#changes');
    const note = panel?.querySelector<HTMLElement>('[role=status]');
    const body = panel?.querySelector<HTMLElement>('#changes-body');
    if (!panel || !note || !body) throw new Error('Missing the change log');
    let [wasOpen, stopped] = [false, false];
    const ask = oneAtATime(fetchChanges);

    async function fill(into: HTMLElement, say: HTMLElement): Promise<void> {
        if (into.childElementCount) return;
        say.textContent = 'Opening the change log…';
        const changes = await ask();
        if (stopped) return;
        const missing = changes
            ? 'There is nothing here yet.'
            : 'It did not arrive. Please try again later.';
        say.textContent = changes?.length ? '' : missing;
        into.replaceChildren(...daysOf(changes ?? []).flatMap(dayBlock));
    }

    function update(state: AppState): void {
        const isOpen = state.panel === 'changes';
        if (panel) panel.hidden = !isOpen;
        if (isOpen && !wasOpen && body && note) {
            void fill(body, note);
            // It can arrive after the press that asked for it, whose menu has closed by then.
            const focused = document.activeElement;
            if (focused === document.body || focused?.id === 'menu')
                panel?.querySelector('h2')?.focus({ preventScroll: true });
        }
        wasOpen = isOpen;
    }

    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        stop() {
            stopped = true;
            stopUpdates();
            panel.hidden = true;
        },
    };
}
