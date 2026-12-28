import type { Park } from '../shared/contract';
import type { RecordBook } from '../shared/record-book';
import { calendarDay, clockAt } from '../shared/ride-rows';
import { RIDES } from '../shared/rides';
import { barsFor, dayInYear, extremesOf, longestWaits, mostStopped, type Bar } from './record-rows';
import type { AppState, Store } from './store';

const TIMEOUT_MS = 20_000;
const REFRESH_MS = 600_000;
const PARKS: readonly (readonly [Park, string])[] = [
    ['dl', 'Disneyland Park'],
    ['dca', 'Disney California Adventure'],
];

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
}

const minutes = (average: number) => `${Math.round(average)} min`;

function rowOf(cells: readonly string[], tag: 'td' | 'th' = 'td') {
    const row = element('tr');
    row.append(
        ...cells.map((text) => {
            const cell = element(tag, text);
            if (cell instanceof HTMLTableCellElement && tag === 'th') cell.scope = 'col';
            return cell;
        }),
    );
    return row;
}

function tableOf(heads: readonly string[], rows: readonly (readonly string[])[]) {
    const table = element('table', '', 'record-table');
    const [top, body] = [element('thead'), element('tbody')];
    top.append(rowOf(heads, 'th'));
    body.append(...rows.map((cells) => rowOf(cells)));
    table.append(top, body);
    return table;
}

function headline({ longest }: { longest: RecordBook['days'][number]['longest'] }): HTMLElement {
    const box = element('div', '', 'record-top');
    const name = RIDES.find(({ id }) => id === longest.ride)?.name ?? 'A ride';
    box.append(
        element('span', 'Longest wait on record'),
        element('strong', `${longest.wait} min`),
        element('span', name),
        element('small', `${dayInYear(calendarDay(longest.at))}, ${clockAt(longest.at)}`),
    );
    return box;
}

function chartOf(name: string, bars: readonly Bar[]): HTMLElement {
    const figure = element('figure', '', 'record-chart');
    const [caption, readout, plot] = [
        element('figcaption', name),
        element('span', '', 'record-readout'),
        element('div', '', 'record-bars'),
    ];
    const nodes = bars.map(({ share }) => {
        const bar = element('i');
        bar.style.height = `${share * 100}%`;
        return bar;
    });
    const point = (index: number) => {
        const bar = bars[index];
        if (!bar) return;
        readout.textContent = `${bar.day}: ${minutes(bar.average)}`;
        nodes.forEach((node, i) => node.classList.toggle('pointed', i === index));
    };
    const last = bars.length - 1;
    const follow = (event: PointerEvent) => {
        const { left, width } = plot.getBoundingClientRect();
        const index = Math.floor(((event.clientX - left) / width) * bars.length);
        point(Math.min(Math.max(index, 0), last));
    };
    plot.addEventListener('pointermove', follow);
    plot.addEventListener('pointerdown', follow);
    // A finger that lifts has left too, and its visitor still wants to read the answer.
    plot.addEventListener('pointerleave', ({ pointerType }) => {
        if (pointerType === 'mouse') point(last);
    });
    // The table below says the same to whoever cannot see the bars.
    plot.ariaHidden = 'true';
    plot.append(...nodes);
    caption.append(readout);
    figure.append(caption, plot);
    point(last);
    return figure;
}

function everyDay({ days }: RecordBook): HTMLElement {
    const details = element('details');
    const rows = days.toReversed().map(({ date, average: { dl, dca } }) => {
        const said = (average: number | null) => (average === null ? 'Unknown' : minutes(average));
        return [dayInYear(date), said(dl), said(dca)];
    });
    details.append(
        element('summary', 'Every day as a table'),
        tableOf(['Day', 'Disneyland', 'California Adventure'], rows),
    );
    return details;
}

function averages(book: RecordBook): HTMLElement[] {
    const charts = PARKS.flatMap(([park, name]) => {
        const bars = barsFor(book.days, park);
        if (bars.length === 0) return [];
        const extremes = extremesOf(book.days, park);
        const said =
            extremes &&
            element(
                'p',
                `Busiest: ${extremes.busiest.day}. Quietest: ${extremes.quietest.day}.`,
                'record-said',
            );
        return [chartOf(name, bars), ...(said ? [said] : [])];
    });
    return [element('h3', 'Average wait each day'), ...charts, everyDay(book)];
}

function pagesOf(book: RecordBook): HTMLElement[] {
    const [first] = book.days;
    const longest = book.days.map((day) => day.longest).sort((a, b) => b.wait - a.wait)[0];
    if (!first || !longest) return [];
    const count = book.days.length === 1 ? '1 day' : `${book.days.length} days`;
    const stopped = mostStopped(book);
    const list = element('ul', '', 'record-stops');
    list.append(
        ...stopped.map(({ name, text }) => {
            const item = element('li');
            item.append(element('b', name), element('span', text));
            return item;
        }),
    );
    return [
        element('p', `${count} on record, since ${dayInYear(first.date)}.`),
        headline({ longest }),
        ...averages(book),
        element('h3', 'Longest waits by ride'),
        tableOf(
            ['Ride', 'Wait', 'Day'],
            longestWaits(book).map(({ name, wait, day }) => [name, `${wait} min`, day]),
        ),
        ...(stopped.length ? [element('h3', 'Stopped most often'), list] : []),
    ];
}

function isBook(value: unknown): value is RecordBook {
    if (typeof value !== 'object' || value === null) return false;
    const { version, days, rides } = value as Partial<RecordBook>;
    return version === 1 && Array.isArray(days) && typeof rides === 'object';
}

async function fetchBook(): Promise<RecordBook | undefined> {
    try {
        const response = await fetch('/api/records', { signal: AbortSignal.timeout(TIMEOUT_MS) });
        const answer: unknown = response.ok ? await response.json() : undefined;
        return isBook(answer) ? answer : undefined;
    } catch {
        /* The panel says that nothing arrived, and opening it again asks again. */
        return undefined;
    }
}

export function showRecords(store: Store<AppState>): { stop(): void } {
    const panel = document.querySelector<HTMLElement>('#records');
    const body = document.querySelector<HTMLElement>('#records-body');
    const note = document.querySelector<HTMLElement>('#records-note');
    if (!panel || !body || !note) throw new Error('Missing the record book');
    let [readAt, stopped] = [-Infinity, false];

    async function refresh(): Promise<void> {
        const now = performance.now();
        if (!body || !note || now - readAt < REFRESH_MS) return;
        readAt = now;
        const isFirst = body.childElementCount === 0;
        if (isFirst) note.textContent = 'Opening the record book…';
        const book = await fetchBook();
        if (stopped) return;
        const pages = book ? pagesOf(book) : [];
        if (pages.length === 0) readAt = -Infinity;
        if (pages.length === 0 && !isFirst) return;
        const nothing = book
            ? 'The first day has not been written yet. Please come back in an hour.'
            : 'The record book did not arrive. Please try again later.';
        note.textContent = pages.length ? '' : nothing;
        body.replaceChildren(...pages);
    }

    let wasOpen = false;
    function update(state: AppState): void {
        const isOpen = state.panel === 'records';
        if (panel) panel.hidden = !isOpen;
        if (isOpen && !wasOpen) {
            void refresh();
            // It can arrive after the press that asked for it, whose menu has closed by then.
            const focused = document.activeElement;
            if (focused === document.body || focused?.id === 'menu') {
                panel?.querySelector('h2')?.focus({ preventScroll: true });
            }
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
