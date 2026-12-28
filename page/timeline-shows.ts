import type { Show } from '../shared/contract';
import { calendarDay, clockAt } from '../shared/ride-rows';
import { isWatching, watch, WORLD_OF_COLOR } from './shows';
import type { AppState, Store } from './store';
import { nameOf, type Range } from './timeline';
import { layPoints, rankOf, spread } from './timeline-points';

// Room for a mouse and for a fingertip, without moving a dot far from its moment.
const [FINE_GAP, COARSE_GAP] = [26, 28];
const SPACE = 8;
// How far to the side of its dot a name may begin before it seems to belong to another.
const FARTHEST = 16;
// How far the middle of a dot stands above the chart.
const STEM = 20;
const SVG = 'http://www.w3.org/2000/svg';

export interface ShowPoints {
    // Takes one showing of each show, in order.
    draw(shows: readonly Show[], range: Range): void;
    mark(state: AppState): void;
}

const keyOf = ({ name, at }: Show) => `${name} ${at}`;
// The colour that a show has all over the timeline.
export const colourOf = ({ kind, name }: Show) => (name === WORLD_OF_COLOR ? 'water' : kind);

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

// Joins each dot to its own moment on the chart below.
function drawStems(stems: SVGElement, points: readonly { show: Show; at: number; x: number }[]) {
    const lines = points.map(({ show, at, x }) => {
        const line = document.createElementNS(SVG, 'line');
        const { height } = stems.getBoundingClientRect();
        const ends = { x1: at, y1: height, x2: x, y2: height - STEM };
        Object.entries(ends).forEach(([key, value]) => line.setAttribute(key, String(value)));
        line.setAttribute('class', colourOf(show));
        return line;
    });
    stems.replaceChildren(...lines);
}

// Names are written out where they fit, side by side in the order of their dots.
function writeNames(points: readonly Placed[], room: number, chosen: string | undefined): void {
    const rank = ({ show }: Placed) => (keyOf(show) === chosen ? -1 : rankOf(show));
    const wide = new Map(
        points.map(({ node }) => [node, (node.querySelector('span')?.offsetWidth ?? 0) + SPACE]),
    );
    const widthOf = ({ node }: Placed) => wide.get(node) ?? 0;
    const middlesOf = (some: readonly Placed[]) =>
        spread(
            some.map(({ x }) => x),
            some.map(widthOf),
            room,
        );
    let written: readonly Placed[] = [];
    for (const point of points.toSorted((a, b) => rank(a) - rank(b))) {
        const tried = points.filter((each) => each === point || written.includes(each));
        const middles = middlesOf(tried);
        const near = tried.every((each, i) => {
            const off = Math.abs((middles[i] ?? 0) - each.x);
            return off <= widthOf(each) / 2 + FARTHEST;
        });
        if (near && tried.reduce((sum, each) => sum + widthOf(each), 0) <= room) written = tried;
    }
    const middles = middlesOf(written);
    for (const point of points) {
        const { node, x } = point;
        const i = written.indexOf(point);
        const half = widthOf(point) / 2;
        const middle = middles[i] ?? Math.max(Math.min(x, room - half), half);
        node.classList.toggle('unnamed', i < 0);
        node.style.setProperty('--shift', `${middle - x}px`);
    }
}

// The buttons that take the visitor to each parade and show.
export function createShowPoints(
    row: HTMLElement,
    stems: SVGElement,
    store: Store<AppState>,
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
            const points = width ? layPoints(shows, range, width, gap) : [];
            const focused = placed.find(({ node }) => node === document.activeElement);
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
            // The next showing takes over the focus of one that has just been taken away
            if (focused && !focused.node.isConnected)
                placed.find(({ show }) => show.name === focused.show.name)?.node.focus();
            drawStems(stems, points);
            writeNames(placed, width, named);
            mark(store.get());
        },
    };
}
