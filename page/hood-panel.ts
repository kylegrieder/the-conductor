import { loadStatus } from './guide-status';
import { fetchLater } from './scene/fetch-later';
import type { Figures } from './scene/meter';
import type { AppState, Store } from './store';

export interface HoodPanel {
    show(figures: Figures): void;
    stop(): void;
}

function rowFor(list: HTMLElement, label: string): HTMLElement {
    const known = [...list.querySelectorAll('dt')].find((term) => term.textContent === label);
    if (known?.nextElementSibling instanceof HTMLElement) return known.nextElementSibling;
    const [term, value] = [document.createElement('dt'), document.createElement('dd')];
    term.textContent = label;
    list.append(term, value);
    return value;
}

export function showHood(store: Store<AppState>, calm: boolean): HoodPanel {
    const panel = document.querySelector<HTMLElement>('#hood');
    const list = document.querySelector<HTMLElement>('#hood-figures');
    const asking = document.querySelector<HTMLElement>('#hood-ask');
    if (!panel || !list) throw new Error('Missing the panel of site engineering specs');
    let figures: Figures | undefined;
    let guide: Awaited<ReturnType<typeof loadStatus>> = { open: false };
    let wasOpen = false;

    const rows = fetchLater(
        'The figures',
        async () => (await import('./hood-rows')).hoodRows,
        () => paint(store.get()),
    );

    function paint(state: AppState): void {
        const rowsOf = rows.get();
        if (!list || !rowsOf) return;
        for (const [label, value] of rowsOf(state, figures, guide, calm)) {
            const cell = rowFor(list, label);
            if (cell.textContent !== value) cell.textContent = value;
        }
    }

    function update(state: AppState): void {
        const open = state.panel === 'hood';
        if (panel) panel.hidden = !open;
        if (open) paint(state);
        if (open && !wasOpen) {
            void loadStatus().then((status) => {
                guide = status;
                if (asking) asking.hidden = !status.open;
                paint(store.get());
            });
        }
        wasOpen = open;
    }

    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        show(next) {
            figures = next;
            paint(store.get());
        },
        stop() {
            stopUpdates();
            rows.stop();
            panel.hidden = true;
        },
    };
}
