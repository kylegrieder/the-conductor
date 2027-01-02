import type { Park } from '../../shared/contract';
import type { ResortMap } from '../map/types';

export interface Orbit {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly distance: number;
    readonly turn: number;
    readonly tilt: number;
}
// A pan is measured in canvas heights, so the ground keeps up with the finger at any size.
export type Move =
    | { readonly kind: 'pan'; readonly dx: number; readonly dy: number }
    | { readonly kind: 'drag'; readonly dx: number; readonly dy: number }
    | { readonly kind: 'zoom'; readonly factor: number }
    | { readonly kind: 'home' };

export const WHOLE_RESORT: Orbit = { x: -8, y: 0, z: -4, distance: 158, turn: 0.2, tilt: 0.66 };
// Outside each park's gates, looking in.
const PARK_VIEWS: Readonly<Record<Park, Orbit>> = {
    dl: { x: 0.5, y: 1.4, z: -11, distance: 22, turn: 0.05, tilt: 0.34 },
    dca: { x: 0, y: 1.2, z: 6, distance: 22, turn: 3.14, tilt: 0.34 },
};
export const viewOf = (park: Park | undefined): Orbit => (park ? PARK_VIEWS[park] : WHOLE_RESORT);
export const FIELD_OF_VIEW = 38;
const RIDE_VIEW = { distance: 30, turn: 0.2, tilt: 0.55 } as const;
// Aiming this far short of a ride draws it in the top part of the screen.
export const LIFT = 10;

export function rideView(
    map: Pick<ResortMap, 'rides'>,
    id: string,
    foot = 0,
    lifted = false,
): Orbit | undefined {
    const ride = map.rides.find((other) => other.id === id);
    if (!ride) return undefined;
    const short = lifted ? LIFT : 0;
    const { turn } = RIDE_VIEW;
    return {
        ...RIDE_VIEW,
        x: ride.x + Math.sin(turn) * short,
        y: foot + 2,
        z: ride.z + Math.cos(turn) * short,
    };
}
const EDGES = { west: -84, east: 48, north: -80, south: 64 } as const;
const KEY_STEP = 40;
const KEY_PAN = 0.08;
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

function panned(orbit: Orbit, dx: number, dy: number, pullBack: number): Orbit {
    const viewHeight = 2 * Math.tan((FIELD_OF_VIEW * Math.PI) / 360) * orbit.distance * pullBack;
    const across = dx * viewHeight;
    // Ground seen at a low angle is squashed on screen, so the same drag covers more of it.
    const away = (dy * viewHeight) / Math.max(Math.sin(orbit.tilt), 0.35);
    const [sin, cos] = [Math.sin(orbit.turn), Math.cos(orbit.turn)];
    return {
        ...orbit,
        x: clamp(orbit.x - cos * across - sin * away, EDGES.west, EDGES.east),
        z: clamp(orbit.z + sin * across - cos * away, EDGES.north, EDGES.south),
    };
}

export function moved(orbit: Orbit, move: Move, pullBack = 1): Orbit {
    if (move.kind === 'pan') return panned(orbit, move.dx, move.dy, pullBack);
    if (move.kind === 'home') return WHOLE_RESORT;
    if (move.kind === 'zoom') {
        // Some flights end closer than this, and zooming in must not pull back from there.
        const nearest = Math.min(14, orbit.distance);
        return { ...orbit, distance: clamp(orbit.distance * move.factor, nearest, 240) };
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

export function pullBackFor(aspect: number, small: boolean): number {
    return small ? 1.5 : Math.max(1, 1.35 / Math.max(aspect, 0.9));
}

export function fitted(orbit: Orbit, aspect: number, small: boolean): Orbit {
    return { ...orbit, distance: orbit.distance * pullBackFor(aspect, small) };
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

const LARGEST_ZOOM_STEP = 0.25;

interface Finger {
    readonly x: number;
    readonly y: number;
}

function gap(fingers: ReadonlyMap<number, Finger>): number {
    const [a, b] = [...fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}

function keyPan(dx: number, dy: number): Move {
    return { kind: 'pan', dx: Math.sign(dx) * KEY_PAN, dy: Math.sign(dy) * KEY_PAN };
}

// Browsers report a trackpad pinch as tiny wheel steps with Ctrl held.
function wheelZoom({ deltaY, ctrlKey }: WheelEvent): number {
    const amount = deltaY * (ctrlKey ? 0.01 : 0.001);
    return Math.exp(Math.min(Math.max(amount, -LARGEST_ZOOM_STEP), LARGEST_ZOOM_STEP));
}

export function listenForMoves(
    target: HTMLElement,
    onMove: (move: Move) => void,
    // Whether one finger slides the map, as two do otherwise.
    slides: () => boolean = () => false,
): () => void {
    const fingers = new Map<number, Finger>();
    let panning = false;
    const stop = new AbortController();
    const { signal } = stop;
    const release = ({ pointerId }: PointerEvent) => void fingers.delete(pointerId);
    target.addEventListener(
        'pointerdown',
        ({ pointerId, button, shiftKey, clientX: x, clientY: y }) => {
            if (button !== 0 && button !== 2) return;
            // Two fingers rarely lift together, so the last one down must not start a turn.
            panning = fingers.size > 0 || button === 2 || shiftKey;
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
            const [dx, dy] = [x - before.x, y - before.y];
            if (fingers.size === 1 && !panning && !slides())
                return onMove({ kind: 'drag', dx, dy });
            // Each finger moves the middle of the touch by only its share.
            const share = 1 / (fingers.size * target.clientHeight);
            onMove({ kind: 'pan', dx: dx * share, dy: dy * share });
            if (gapBefore && gap(fingers)) {
                onMove({ kind: 'zoom', factor: gapBefore / gap(fingers) });
            }
        },
        { signal },
    );
    target.addEventListener('pointerup', release, { signal });
    target.addEventListener('pointercancel', release, { signal });
    // A menu or another app can take the pointer without any release event.
    target.addEventListener('lostpointercapture', release, { signal });
    // Holding the right button pans, so its menu would get in the way.
    target.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    target.addEventListener(
        'wheel',
        (event) => {
            event.preventDefault();
            onMove({ kind: 'zoom', factor: wheelZoom(event) });
        },
        { signal, passive: false },
    );
    target.addEventListener(
        'keydown',
        (event) => {
            const move = KEY_MOVES[event.key];
            if (!move || event.ctrlKey || event.metaKey || event.altKey) return;
            event.preventDefault();
            const pans = (event.shiftKey || slides()) && move.kind === 'drag';
            onMove(pans ? keyPan(move.dx, move.dy) : move);
        },
        { signal },
    );
    return () => stop.abort();
}
