import type { Area } from './labels';

export interface Point {
    readonly x: number;
    readonly y: number;
}

// Where a ride stands on the screen: its column, which leans away from the middle of the view.
export interface Spot {
    readonly id: string;
    readonly foot: Point;
    readonly top: Point;
    readonly radius: number;
    // Closed rides have a place in the park but no column to touch.
    readonly standing: boolean;
    readonly label?: Area;
}

const REACH = 32;
const WOBBLE = 8;

const inside = ({ x, y }: Point, { left, top, right, bottom }: Area) =>
    x >= left && x <= right && y >= top && y <= bottom;

function distance({ x, y }: Point, { foot, top }: Spot): number {
    const [dx, dy] = [top.x - foot.x, top.y - foot.y];
    const length = dx * dx + dy * dy;
    const along = length ? ((x - foot.x) * dx + (y - foot.y) * dy) / length : 0;
    const share = Math.min(Math.max(along, 0), 1);
    return Math.hypot(x - foot.x - dx * share, y - foot.y - dy * share);
}

export function pickRide(
    point: Point,
    spots: readonly Spot[],
    exactly = false,
): string | undefined {
    const labelled = spots.find(({ label }) => label && inside(point, label));
    if (labelled) return labelled.id;
    let best: { readonly id: string; readonly away: number } | undefined;
    for (const spot of spots) {
        if (exactly && !spot.standing) continue;
        const away = distance(point, spot);
        if (away > (exactly ? spot.radius : Math.max(REACH, spot.radius))) continue;
        if (!best || away < best.away) best = { id: spot.id, away };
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
