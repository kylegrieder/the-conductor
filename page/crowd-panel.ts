import type { Park } from '../shared/contract';
import { parkDay } from '../shared/ride-rows';
import { dayName, quietestDays, weeksOf, type DayCell } from './crowd-days';
import type { AppState, Store } from './store';

const PARKS: readonly (readonly [Park, string])[] = [
    ['dl', 'Disneyland Park'],
    ['dca', 'Disney California Adventure'],
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
}

function cellFor(day: DayCell | undefined): HTMLElement {
    const cell = element('td');
    if (!day) return cell;
    const { date, level, low, high, label, isToday } = day;
    cell.dataset.level = String(level);
    if (isToday) cell.ariaCurrent = 'date';
    cell.title = `${dayName(date)}: ${level} out of 10, likely ${low} to ${high}`;
    cell.append(element('small', label), element('b', String(level)));
    return cell;
}

function monthOf(name: string, weeks: ReturnType<typeof weeksOf>): HTMLElement {
    const table = element('table', '', 'crowd-days');
    const head = element('tr');
    head.append(
        ...WEEKDAYS.map((day) => {
            const cell = element('th', day.slice(0, 1));
            cell.scope = 'col';
            cell.abbr = day;
            cell.ariaLabel = day;
            return cell;
        }),
    );
    const body = element('tbody');
    for (const week of weeks) {
        const row = element('tr');
        row.append(...week.map(cellFor));
        body.append(row);
    }
    const top = element('thead');
    top.append(head);
    table.append(element('caption', name), top, body);
    return table;
}

export function showCrowds(store: Store<AppState>): { stop(): void } {
    const panel = document.querySelector<HTMLElement>('#calendar');
    const days = document.querySelector<HTMLElement>('#calendar-days');
    const best = document.querySelector<HTMLElement>('#calendar-best');
    if (!panel || !days || !best) throw new Error('Missing the crowd calendar');
    let painted: string | undefined;

    function paint({ snapshot, now }: AppState): void {
        if (!days || !best) return;
        const [crowds, today] = [snapshot?.crowds, parkDay(now)];
        const known = JSON.stringify([crowds, today]);
        if (known === painted) return;
        painted = known;
        const tables = PARKS.flatMap(([park, name]) => {
            const weeks = weeksOf(crowds?.[park] ?? [], today);
            return weeks.length ? [monthOf(name, weeks)] : [];
        });
        days.replaceChildren(...tables);
        const quiet = crowds ? quietestDays(crowds, today) : [];
        const list = new Intl.ListFormat('en-US').format(quiet.map((day) => day.replace(',', '')));
        best.textContent = tables.length
            ? list && `Quietest days ahead: ${list}.`
            : 'The crowd levels have not arrived yet. Please try again later.';
        best.hidden = best.textContent === '';
    }

    function update(state: AppState): void {
        const isOpen = state.panel === 'calendar';
        const opening = isOpen && panel?.hidden;
        if (isOpen) paint(state);
        if (panel) panel.hidden = !isOpen;
        // It can arrive after the press that asked for it, whose menu has closed by then.
        const focused = document.activeElement;
        if (opening && (focused === document.body || focused?.id === 'menu')) {
            panel?.querySelector('h2')?.focus({ preventScroll: true });
        }
    }

    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        stop() {
            stopUpdates();
            panel.hidden = true;
        },
    };
}
