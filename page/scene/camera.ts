export interface Orbit {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly distance: number;
    readonly turn: number;
    readonly tilt: number;
}
export type Move =
    | { readonly kind: 'drag'; readonly dx: number; readonly dy: number }
    | { readonly kind: 'zoom'; readonly factor: number }
    | { readonly kind: 'home' };

export const WHOLE_RESORT: Orbit = { x: -8, y: 0, z: -4, distance: 158, turn: 0.2, tilt: 0.66 };
const KEY_STEP = 40;
const DRIFT_AFTER = 4;
const KEY_MOVES: Readonly<Record<string, Move>> = {
    ArrowLeft: { kind: 'drag', dx: KEY_STEP, dy: 0 },
    ArrowRight: { kind: 'drag', dx: -KEY_STEP, dy: 0 },
    ArrowUp: { kind: 'drag', dx: 0, dy: KEY_STEP },
    ArrowDown: { kind: 'drag', dx: 0, dy: -KEY_STEP },
    '+': { kind: 'zoom', factor: 0.85 },
    '=': { kind: 'zoom', factor: 0.85 },
    '-': { kind: 'zoom', factor: 1 / 0.85 },
    Home: { kind: 'home' },
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function moved(orbit: Orbit, move: Move): Orbit {
    if (move.kind === 'home') return WHOLE_RESORT;
    if (move.kind === 'zoom') {
        return { ...orbit, distance: clamp(orbit.distance * move.factor, 14, 240) };
    }
    return {
        ...orbit,
        turn: orbit.turn - move.dx * 0.005,
        tilt: clamp(orbit.tilt + move.dy * 0.004, 0.12, 1.45),
    };
}

// A slow sway, so an untouched park still shows its depth.
export function drifted(orbit: Orbit, untouchedFor: number, step: number): Orbit {
    const swaying = untouchedFor - DRIFT_AFTER;
    if (swaying <= 0) return orbit;
    return { ...orbit, turn: orbit.turn + Math.sin(swaying * 0.11) * 0.018 * step };
}

export function fitted(orbit: Orbit, aspect: number, small: boolean): Orbit {
    const pullBack = small ? 1.5 : Math.max(1, 1.35 / Math.max(aspect, 0.9));
    return { ...orbit, distance: orbit.distance * pullBack };
}

export function eased(from: Orbit, to: Orbit, share: number): Orbit {
    const mix = (a: number, b: number) => a + (b - a) * share;
    return {
        x: mix(from.x, to.x),
        y: mix(from.y, to.y),
        z: mix(from.z, to.z),
        distance: mix(from.distance, to.distance),
        turn: mix(from.turn, to.turn),
        tilt: mix(from.tilt, to.tilt),
    };
}

export function eyeOf({ x, y, z, distance, turn, tilt }: Orbit): [number, number, number] {
    const flat = Math.cos(tilt) * distance;
    return [x + Math.sin(turn) * flat, y + Math.sin(tilt) * distance, z + Math.cos(turn) * flat];
}

interface Finger {
    readonly x: number;
    readonly y: number;
}

function gap(fingers: ReadonlyMap<number, Finger>): number {
    const [a, b] = [...fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}

export function listenForMoves(target: HTMLElement, onMove: (move: Move) => void): () => void {
    const fingers = new Map<number, Finger>();
    const stop = new AbortController();
    const { signal } = stop;
    const release = ({ pointerId }: PointerEvent) => void fingers.delete(pointerId);
    target.addEventListener(
        'pointerdown',
        ({ pointerId, button, clientX: x, clientY: y }) => {
            if (button !== 0) return;
            target.setPointerCapture(pointerId);
            fingers.set(pointerId, { x, y });
        },
        { signal },
    );
    target.addEventListener(
        'pointermove',
        ({ pointerId, clientX: x, clientY: y }) => {
            const before = fingers.get(pointerId);
            if (!before) return;
            const gapBefore = gap(fingers);
            fingers.set(pointerId, { x, y });
            if (fingers.size === 1) onMove({ kind: 'drag', dx: x - before.x, dy: y - before.y });
            else if (gapBefore && gap(fingers)) {
                onMove({ kind: 'zoom', factor: gapBefore / gap(fingers) });
            }
        },
        { signal },
    );
    target.addEventListener('pointerup', release, { signal });
    target.addEventListener('pointercancel', release, { signal });
    // A menu or another app can take the pointer without any release event.
    target.addEventListener('lostpointercapture', release, { signal });
    target.addEventListener(
        'wheel',
        (event) => {
            event.preventDefault();
            onMove({ kind: 'zoom', factor: Math.exp(event.deltaY * 0.001) });
        },
        { signal, passive: false },
    );
    target.addEventListener(
        'keydown',
        (event) => {
            const move = KEY_MOVES[event.key];
            if (!move || event.ctrlKey || event.metaKey || event.altKey) return;
            event.preventDefault();
            onMove(move);
        },
        { signal },
    );
    return () => stop.abort();
}
