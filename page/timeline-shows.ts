import type { Show } from '../shared/contract';
import { calendarDay, clockAt } from '../shared/ride-rows';
import { isWatching, watch, WORLD_OF_COLOR } from './shows';
import type { AppState, Store } from './store';
import { nameOf, type Range } from './timeline';
import { layPoints, rankOf } from './timeline-points';

// Room for a mouse, and for a fingertip.
const [FINE_GAP, COARSE_GAP] = [26, 34];
const SPACE = 8;

export interface ShowPoints {
    draw(shows: readonly Show[], range: Range): void;
    mark(state: AppState): void;
}

const keyOf = ({ name, at }: Show) => `${name} ${at}`;
const colourOf = ({ kind, name }: Show) => (name === WORLD_OF_COLOR ? 'water' : kind);

function labelFor(show: Show, now: number): string {
    const today = calendarDay(show.at) === calendarDay(now);
    return `Watch ${nameOf(show)}, ${today ? 'today' : 'yesterday'} at ${clockAt(show.at)}`;
}

function pointFor(show: Show): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `point ${colourOf(show)}`;
    const label = document.createElement('span');
    label.textContent = nameOf(show);
    button.append(label);
    return button;
}

interface Placed {
    readonly show: Show;
    readonly x: number;
    readonly node: HTMLButtonElement;
}

// Names are written out where they fit, the chosen show first and then the rarest.
function writeNames(points: readonly Placed[], room: number, chosen: string | undefined): void {
    const rank = ({ show }: Placed) => (keyOf(show) === chosen ? -1 : rankOf(show));
    const taken: (readonly [number, number])[] = [];
    for (const { x, node } of points.toSorted((a, b) => rank(a) - rank(b))) {
        const label = node.querySelector('span');
        const half = (label?.offsetWidth ?? 0) / 2;
        const middle = Math.max(Math.min(x, room - half), half);
        const [left, right] = [middle - half, middle + half];
        const clear = taken.every(([from, to]) => right + SPACE < from || left - SPACE > to);
        if (clear) taken.push([left, right]);
        node.classList.toggle('unnamed', !clear);
        node.style.setProperty('--shift', `${middle - x}px`);
    }
}

// The buttons that take the visitor to each parade and show.
export function createShowPoints(
    row: HTMLElement,
    store: Store<AppState>,
    calm: boolean,
): ShowPoints {
    let placed: readonly Placed[] = [];
    let named: string | undefined;

    function mark(state: AppState): void {
        const { watching, playing } = state;
        const chosen = watching && isWatching(state) ? keyOf(watching) : undefined;
        for (const { show, node } of placed) {
            const on = keyOf(show) === chosen;
            node.classList.toggle('chosen', on);
            const pressed = String(on && playing === 'show');
            if (node.ariaPressed !== pressed) node.ariaPressed = pressed;
        }
        // Measuring the names is slow, and this runs on every frame of a show.
        if (chosen !== named) writeNames(placed, row.clientWidth, chosen);
        named = chosen;
    }

    return {
        mark,
        draw(shows, range) {
            const gap = matchMedia('(pointer: coarse)').matches ? COARSE_GAP : FINE_GAP;
            const width = row.clientWidth;
            const points = width ? layPoints(shows, range, width, gap, calm) : [];
            const before = new Map(placed.map(({ show, node }) => [keyOf(show), node]));
            placed = points.map(({ show, x }) => {
                const key = keyOf(show);
                const node = before.get(key) ?? pointFor(show);
                node.style.left = `${x}px`;
                node.ariaLabel = labelFor(show, range.now);
                node.onclick = () => store.set(watch(store.get(), show));
                before.delete(key);
                return { show, x, node };
            });
            for (const node of before.values()) node.remove();
            // Moving a button that is already in its place would drop the keyboard's focus.
            placed.forEach(({ node }, i) => {
                if (row.children[i] !== node) row.insertBefore(node, row.children[i] ?? null);
            });
            writeNames(placed, width, named);
            mark(store.get());
        },
    };
}
