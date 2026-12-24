import { busiestHour, rideRows, type RideRow } from '../shared/ride-rows';
import type { AppState, Store } from './store';

function element<T extends Element>(selector: string): T {
    const found = document.querySelector<T>(selector);
    if (!found) throw new Error(`Missing element ${selector}`);
    return found;
}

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

export function showList(store: Store<AppState>): () => void {
    const statusLine = element<HTMLElement>('#status');
    const busiestLine = element<HTMLElement>('#busiest');
    const table = element<HTMLTableElement>('#rides');
    const body = element<HTMLTableSectionElement>('#rides tbody');
    let shownRows = '';
    let before: Pick<AppState, 'snapshot' | 'now'> | undefined;

    return store.subscribe(({ snapshot, now, status }) => {
        setText(statusLine, status);
        // The timeline changes the state many times a second, but the list always stays live.
        if (!snapshot || (before?.snapshot === snapshot && before.now === now)) return;
        before = { snapshot, now };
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
    });
}
