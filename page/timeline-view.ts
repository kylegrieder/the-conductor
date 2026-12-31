import { STEP_MS } from '../shared/contract';
import { skyAt } from './scene/astronomy';
import type { Show } from '../shared/contract';
import { isWatching } from './shows';
import type { AppState, Store } from './store';
import {
    advance,
    averages,
    choose,
    describeTime,
    drift,
    offered,
    pressSpeed,
    pressTimeline,
    rangeOf,
    SPEEDS,
    type Point,
    type Range,
    type TimelineButton,
} from './timeline';
import { needsRedraw, pickShowings } from './timeline-points';
import { colourOf, createShowPoints } from './timeline-shows';
import { clockAt } from '../shared/ride-rows';
import { weatherText } from '../shared/weather';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const STRIP_STEP = 20 * MINUTE;
const LONGEST_FRAME = 0.1;
// As wide as "12 am" and the gap after it, in pixels.
const LABEL_WIDTH = 52;
// Often enough to follow a replay by ear, without talking over itself.
const SPOKEN_EVERY_MS = 4000;
// The park moves on by itself in between.
const DRIFT_MS = 1000;
const SVG = 'http://www.w3.org/2000/svg';
// Leaves the tallest hour a little room under the top edge.
const HEADROOM = 1.15;

function byId<T extends Element>(id: string, kind: new () => T): T {
    const found = document.getElementById(id);
    if (!(found instanceof kind)) throw new Error(`Missing element #${id}`);
    return found;
}

function shape(name: string, attributes: Readonly<Record<string, string | number>>): SVGElement {
    const node = document.createElementNS(SVG, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
}

const placeIn = ({ from, to }: Range, at: number) => ((at - from) / (to - from)) * 100;

function lightOf(at: number): string {
    const { altitude } = skyAt(at).sun;
    if (altitude > 6) return 'day';
    return altitude > -8 ? 'dusk' : 'night';
}

function strip(range: Range): SVGElement[] {
    const count = Math.ceil((range.to - range.from) / STRIP_STEP);
    const times = Array.from({ length: count }, (_, i) => range.from + i * STRIP_STEP);
    // One block for each spell of light, because blocks side by side leave faint seams.
    const starts = times.filter((at, i) => !i || lightOf(at) !== lightOf(at - STRIP_STEP));
    return starts.map((at, i) => {
        const width = placeIn(range, starts[i + 1] ?? range.to) - placeIn(range, at);
        return shape('rect', {
            x: placeIn(range, at),
            y: 0,
            width,
            height: 100,
            class: lightOf(at),
        });
    });
}

// Breaks the line wherever nothing was open, so a closed night isn't drawn as a short wait.
function lineThrough(points: readonly Point[], range: Range, top: number): string {
    let open = false;
    return points
        .flatMap(({ at, wait }) => {
            const drawn = wait !== null && at >= range.from;
            const command = open ? 'L' : 'M';
            open = drawn;
            if (!drawn) return [];
            return `${command}${placeIn(range, at).toFixed(2)} ${(100 - (wait / top) * 100).toFixed(1)}`;
        })
        .join('');
}

function drawChart({ snapshot }: AppState, range: Range, showings: readonly Show[]): void {
    const chart = byId('chart', SVGSVGElement);
    const { measured, forecast } = snapshot ? averages(snapshot) : { measured: [], forecast: [] };
    const waits = [...measured, ...forecast].map(({ wait }) => wait ?? 0);
    const top = Math.max(...waits, 20) * HEADROOM;
    const last = measured.at(-1);
    // Starts the forecast where the measured line ends, unless the parks were closed.
    const ahead = last?.wait == null ? forecast : [last, ...forecast];
    const now = placeIn(range, range.now);
    const upright = (x: number, name: string) =>
        shape('line', { x1: x, x2: x, y1: 0, y2: 100, class: name });
    chart.replaceChildren(
        ...strip(range),
        ...showings.map((show) => upright(placeIn(range, show.at), `show ${colourOf(show)}`)),
        shape('path', { d: lineThrough(measured, range, top), class: 'measured' }),
        shape('path', { d: lineThrough(ahead, range, top), class: 'ahead' }),
        ...(range.to > range.now ? [upright(now, 'present')] : []),
    );
}

function drawAhead(range: Range): void {
    const ahead = byId('ahead', HTMLElement);
    ahead.hidden = range.to === range.now;
    ahead.style.left = `${placeIn(range, range.now)}%`;
    // Late in the evening there is no room left for the word on a phone.
    const { right } = ahead.getBoundingClientRect();
    ahead.hidden ||= right > byId('day', HTMLElement).getBoundingClientRect().right;
}

function mark(range: Range, at: number, text: string): HTMLElement {
    const node = document.createElement('span');
    node.textContent = text;
    node.style.left = `${placeIn(range, at)}%`;
    return node;
}

// The fewest hours between two labels that leaves room for each, by the width they share.
export const hoursBetweenLabels = (width: number, hours: number): number =>
    [3, 6].find((every) => (width / hours) * every >= LABEL_WIDTH) ?? 12;

function drawHours(range: Range): void {
    const { clientWidth } = byId('hours', HTMLElement);
    const every = hoursBetweenLabels(clientWidth, (range.to - range.from) / HOUR);
    // Two labels closer than this share of the day would touch.
    const room = (every / 2) * HOUR;
    const first = Math.ceil(range.from / HOUR) * HOUR;
    const count = Math.max(Math.floor((range.to - first) / HOUR) + 1, 0);
    const hours = Array.from({ length: count }, (_, i) => first + i * HOUR).filter((at) => {
        const [hour] = clockAt(at).split(':');
        const clear = Math.abs(at - range.now) > room && at - range.from > room / 2;
        return clear && range.to - at > room / 2 && Number(hour) % every === 0;
    });
    const labels = hours.map((at) => mark(range, at, clockAt(at).replace(':00', '')));
    const now = mark(range, range.now, 'Now');
    now.className = range.to > range.now ? 'present' : 'present end';
    byId('hours', HTMLElement).replaceChildren(...labels, now);
}

function showPause(button: HTMLButtonElement, state: AppState): void {
    const watching = isWatching(state);
    // Hiding a focused button drops keyboard visitors at the top of the page.
    if (!watching && document.activeElement === button) byId('time', HTMLInputElement).focus();
    button.hidden = !watching;
    const text = state.playing === 'show' ? 'Pause show' : 'Play show';
    if (button.textContent !== text) button.textContent = text;
}

function showButtons(
    buttons: readonly HTMLButtonElement[],
    state: AppState,
    { now, to }: Range,
): void {
    const { at, playing } = state;
    for (const button of buttons) {
        const name = button.dataset.time;
        // The show's own button takes its place, so that the chart keeps its width
        if (name === 'rest') button.hidden = to === now || isWatching(state);
        if (name === 'show') {
            showPause(button, state);
            continue;
        }
        // Truly disabling it would drop keyboard focus the moment it is pressed.
        if (name === 'now') button.ariaDisabled = String(at === undefined);
        else {
            button.ariaPressed = String(playing === name);
            button.ariaExpanded = String(offered(state) === name);
        }
    }
}

function showSpeeds(buttons: readonly HTMLButtonElement[], state: AppState): void {
    const { playing, replay } = state;
    const offer = offered(state);
    byId('speeds', HTMLElement).hidden = !offer;
    for (const button of buttons) {
        const isOn = playing === offer && button.dataset.speed === `${replay}`;
        button.ariaPressed = String(isOn);
    }
}

export function showTimeline(store: Store<AppState>, calm: boolean): { stop(): void } {
    const listeners = new AbortController();
    const { signal } = listeners;
    const slider = byId('time', HTMLInputElement);
    const clock = byId('clock', HTMLElement);
    const detail = byId('moment', HTMLElement);
    const weather = byId('weather', HTMLElement);
    const traffic = byId('traffic-note', HTMLElement);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-time]')];
    const speeds = [...document.querySelectorAll<HTMLButtonElement>('button[data-speed]')];
    const points = createShowPoints(
        byId('marks', HTMLElement),
        byId('stems', SVGSVGElement),
        store,
    );
    let drawnFor: AppState | undefined;
    let range = rangeOf(undefined, store.get().now);
    let showings: readonly Show[] = [];
    let frame = 0;
    let before = 0;
    let spokenAt = -SPOKEN_EVERY_MS;

    function play(at: number): void {
        const seconds = Math.min((at - before) / 1000, LONGEST_FRAME);
        before = at;
        frame = requestAnimationFrame(play);
        store.set(advance(store.get(), seconds));
    }

    let drifted = performance.now();
    function driftOn(): void {
        const at = performance.now();
        const seconds = (at - drifted) / 1000;
        drifted = at;
        if (!calm) store.set(drift(store.get(), seconds));
    }
    const drifting = setInterval(driftOn, DRIFT_MS);

    function redraw(state: AppState): void {
        range = rangeOf(state.snapshot, state.now);
        slider.max = String(Math.ceil((range.to - range.from) / STEP_MS) * (STEP_MS / MINUTE));
        showings = pickShowings(state.snapshot?.shows ?? [], range, calm, state.watching);
        drawChart(state, range, showings);
        drawHours(range);
        drawAhead(range);
        byId('day', HTMLElement).style.setProperty(
            '--now',
            String(placeIn(range, range.now) / 100),
        );
        points.draw(showings, range);
        drawnFor = state;
    }

    function show(state: AppState): void {
        if (needsRedraw(drawnFor, state)) redraw(state);
        // A time left at the far end would otherwise slip off it as the day moves on.
        if (state.at !== undefined && state.at < range.from) {
            store.set({ at: range.from });
            return;
        }
        const text = describeTime(state);
        clock.textContent = text.clock;
        detail.textContent = text.detail;
        weather.textContent = weatherText(state.snapshot?.weather ?? [], state.at ?? state.now);
        traffic.textContent = text.traffic;
        slider.value = String(((state.at ?? state.now) - range.from) / MINUTE);
        const at = performance.now();
        if (!state.playing || at - spokenAt > SPOKEN_EVERY_MS) {
            spokenAt = at;
            slider.setAttribute('aria-valuetext', `${text.clock} in Anaheim. ${text.detail}`);
        }
        showButtons(buttons, state, range);
        showSpeeds(speeds, state);
        points.mark(state);
        if ((frame !== 0) === (state.playing !== undefined)) return;
        cancelAnimationFrame(frame);
        before = performance.now();
        frame = state.playing ? requestAnimationFrame(play) : 0;
    }

    slider.addEventListener(
        'input',
        () =>
            store.set(
                choose(range, range.from + Number(slider.value) * MINUTE, store.get().watching),
            ),
        { signal },
    );
    for (const button of buttons) {
        const press = () =>
            store.set(pressTimeline(store.get(), button.dataset.time as TimelineButton));
        button.addEventListener('click', press, { signal });
    }
    for (const button of speeds) {
        const replay = SPEEDS.find((speed) => button.dataset.speed === `${speed}`);
        button.addEventListener(
            'click',
            () => {
                if (replay) store.set(pressSpeed(store.get(), replay));
            },
            { signal },
        );
    }
    const resize = () => {
        drawHours(range);
        drawAhead(range);
        points.draw(showings, range);
    };
    window.addEventListener('resize', resize, { signal });
    // The buttons beside it come and go, which changes its width without a resize of the page.
    const width = new ResizeObserver(resize);
    width.observe(byId('marks', HTMLElement));
    const stopUpdates = store.subscribe(show);
    show(store.get());
    return {
        stop() {
            listeners.abort();
            width.disconnect();
            cancelAnimationFrame(frame);
            clearInterval(drifting);
            stopUpdates();
        },
    };
}
