import type { Area } from './labels';

export interface Point {
    readonly x: number;
    readonly y: number;
}

// Where a ride stands on the screen: a line from the ground to the top of its column.
export interface Spot {
    readonly id: string;
    readonly x: number;
    readonly foot: number;
    readonly top: number;
    readonly label?: Area;
}

const REACH = 32;
const WOBBLE = 8;

const inside = ({ x, y }: Point, { left, top, right, bottom }: Area) =>
    x >= left && x <= right && y >= top && y <= bottom;

function distance({ x, y }: Point, { x: column, foot, top }: Spot): number {
    const [high, low] = [Math.min(foot, top), Math.max(foot, top)];
    return Math.hypot(x - column, y - Math.min(Math.max(y, high), low));
}

export function pickRide(point: Point, spots: readonly Spot[]): string | undefined {
    const labelled = spots.find(({ label }) => label && inside(point, label));
    if (labelled) return labelled.id;
    let best: { readonly id: string; readonly away: number } | undefined;
    for (const spot of spots) {
        const away = distance(point, spot);
        if (away <= (best?.away ?? REACH)) best = { id: spot.id, away };
    }
    return best?.id;
}

interface Press extends Point {
    readonly pointer: number;
}

// Tells a tap from a drag, a pinch or a press the browser took over.
export function listenForTaps(target: EventTarget, onTap: (point: Point) => void): () => void {
    const stop = new AbortController();
    const down = new Set<number>();
    let press: Press | undefined;
    let tapped = false;
    const listen = (type: string, handle: (event: PointerEvent) => void) =>
        target.addEventListener(type, (event) => handle(event as PointerEvent), {
            signal: stop.signal,
        });
    const release = ({ pointerId }: PointerEvent) => {
        down.delete(pointerId);
        press = undefined;
    };
    listen('pointerdown', ({ pointerId: pointer, button, clientX: x, clientY: y }) => {
        down.add(pointer);
        press = down.size === 1 && button === 0 ? { pointer, x, y } : undefined;
    });
    listen('pointermove', ({ pointerId, clientX, clientY }) => {
        if (press?.pointer !== pointerId) return;
        if (Math.hypot(clientX - press.x, clientY - press.y) > WOBBLE) press = undefined;
    });
    listen('pointerup', (event) => {
        tapped = press?.pointer === event.pointerId;
        release(event);
    });
    // Phones move the focus just before the click, so acting any sooner would lose it again.
    listen('click', ({ clientX: x, clientY: y }) => {
        if (tapped) onTap({ x, y });
        tapped = false;
    });
    listen('pointercancel', release);
    listen('lostpointercapture', release);
    return () => stop.abort();
}
