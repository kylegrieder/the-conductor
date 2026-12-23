import '@fontsource/limelight/latin-400.css';
import '@fontsource/josefin-sans/latin-400.css';
import '@fontsource/josefin-sans/latin-600.css';
import './style.css';

import type { ParkSnapshot } from '../shared/contract';
import { busiestHour, freshness, rideRows, type RideRow } from './ride-rows';

const REFRESH_MS = 60_000;
const RETRY_EMPTY_MS = 15_000;
const TICK_MS = 30_000;
const TIMEOUT_MS = 20_000;
const COLLECTING = 'Collecting the first readings. This takes a few seconds.';
const UNAVAILABLE = 'Live data is unavailable. Trying again shortly.';

function element<T extends Element>(selector: string): T {
    const found = document.querySelector<T>(selector);
    if (!found) throw new Error(`Missing element ${selector}`);
    return found;
}

const statusLine = element<HTMLElement>('#status');
const busiestLine = element<HTMLElement>('#busiest');
const table = element<HTMLTableElement>('#rides');
const body = element<HTMLTableSectionElement>('#rides tbody');

let snapshot: ParkSnapshot | undefined;
let timer: number | undefined;
let loading = false;
let shownRows = '';

// Rewriting unchanged text would make screen readers announce it again.
function setText(target: HTMLElement, text: string): void {
    if (target.textContent !== text) target.textContent = text;
}

function cell(tag: 'th' | 'td', text: string, className?: string): HTMLTableCellElement {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

function tableRow(row: RideRow): HTMLTableRowElement {
    const name = cell('th', row.name);
    name.scope = 'row';
    const narrowPark = document.createElement('span');
    narrowPark.textContent = row.park;
    name.append(narrowPark);
    const node = document.createElement('tr');
    node.append(
        name,
        cell('td', row.park, 'park'),
        cell('td', row.now, 'now'),
        cell('td', row.high),
        cell('td', row.next),
    );
    return node;
}

function render(): void {
    if (!snapshot) return;
    const now = Date.now();
    const rows = rideRows(snapshot, now);
    const key = JSON.stringify(rows);
    if (key !== shownRows) {
        body.replaceChildren(...rows.map(tableRow));
        shownRows = key;
    }
    table.hidden = rows.length === 0;
    const busiest = busiestHour(snapshot, now);
    setText(busiestLine, busiest ?? '');
    busiestLine.hidden = busiest === null;
    setText(statusLine, freshness(snapshot.updatedAt, now));
}

function isSnapshot(value: unknown): value is ParkSnapshot {
    if (typeof value !== 'object' || value === null) return false;
    const data = value as Partial<ParkSnapshot>;
    return (
        data.version === 1 &&
        Number.isFinite(data.updatedAt) &&
        Array.isArray(data.rides) &&
        Array.isArray(data.forecast)
    );
}

async function refresh(): Promise<number> {
    try {
        const response = await fetch('/api/park', { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (response.status === 503) {
            if (!snapshot) setText(statusLine, COLLECTING);
            return RETRY_EMPTY_MS;
        }
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        const data: unknown = await response.json();
        if (!isSnapshot(data)) throw new Error('Unexpected response');
        // A cache can answer with an older copy than the one already shown.
        if (!snapshot || data.updatedAt >= snapshot.updatedAt) snapshot = data;
        render();
    } catch {
        // The current table stays, and its freshness line shows how old it is.
        if (!snapshot) setText(statusLine, UNAVAILABLE);
    }
    return REFRESH_MS;
}

async function load(): Promise<void> {
    if (loading) return;
    loading = true;
    window.clearTimeout(timer);
    const delay = await refresh();
    loading = false;
    if (!document.hidden) timer = window.setTimeout(() => void load(), delay);
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        window.clearTimeout(timer);
        return;
    }
    render();
    void load();
});
window.setInterval(render, TICK_MS);
void load();
