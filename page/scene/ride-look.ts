const LOOK_SPEED = 0.004;
const KEY_TURN = 0.2;
const MOST_TILT = 1.1;
// A guest who has looked around faces the front again after this long.
const LOOKS_FOR_S = 3;
const LOOKS_BACK = 1.5;
const KEYS: Readonly<Record<string, readonly [turn: number, tilt: number]>> = {
    ArrowLeft: [KEY_TURN, 0],
    ArrowRight: [-KEY_TURN, 0],
    ArrowUp: [0, KEY_TURN],
    ArrowDown: [0, -KEY_TURN],
};

interface Look {
    readonly turn: number;
    readonly tilt: number;
}
interface Finger {
    readonly id: number;
    readonly x: number;
    readonly y: number;
}

export interface RideLook {
    // Faces this far to the left of the way ahead, and comes back to it after looking around.
    face(front: number): void;
    move(step: number): Look;
}

// Lets a guest look around with a finger, a mouse or the arrow keys, for as long as it is active.
export function createRideLook(
    canvas: HTMLCanvasElement,
    isActive: () => boolean,
    signal: AbortSignal,
): RideLook {
    let front = 0;
    let look: Look = { turn: 0, tilt: 0 };
    let idle = 0;
    let finger: Finger | undefined;

    function lookBy(turn: number, tilt: number): void {
        const tilted = Math.min(MOST_TILT, Math.max(-MOST_TILT, look.tilt + tilt));
        look = { turn: look.turn + turn, tilt: tilted };
        idle = 0;
    }

    // Safari does not say how far a finger has moved, so that is worked out here.
    function press({ pointerId: id, clientX: x, clientY: y }: PointerEvent): void {
        finger ??= { id, x, y };
    }
    function drag({ pointerId: id, pointerType, clientX: x, clientY: y }: PointerEvent): void {
        if (finger?.id !== id) return;
        // A finger pulls the view along with it, but a mouse points to where the guest should look.
        const speed = pointerType === 'mouse' ? -LOOK_SPEED : LOOK_SPEED;
        if (isActive()) lookBy((x - finger.x) * speed, (y - finger.y) * speed);
        finger = { id, x, y };
    }
    function release({ pointerId }: PointerEvent): void {
        if (finger?.id === pointerId) finger = undefined;
    }
    function steer(event: KeyboardEvent): void {
        const way = KEYS[event.code];
        if (!way || !isActive() || event.target instanceof HTMLSelectElement) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        lookBy(...way);
    }
    canvas.addEventListener('pointerdown', press, { signal });
    canvas.addEventListener('pointermove', drag, { signal });
    canvas.addEventListener('pointerup', release, { signal });
    canvas.addEventListener('pointercancel', release, { signal });
    canvas.addEventListener('lostpointercapture', release, { signal });
    window.addEventListener('keydown', steer, { signal });

    return {
        face(way) {
            front = way;
            look = { turn: way, tilt: 0 };
        },
        move(step) {
            idle = finger ? 0 : idle + step;
            if (idle < LOOKS_FOR_S) return look;
            const left = Math.exp(-step * LOOKS_BACK);
            // The short way round, for somebody who has turned right about.
            const away = look.turn - front;
            const near = Math.atan2(Math.sin(away), Math.cos(away));
            look = { turn: front + near * left, tilt: look.tilt * left };
            return look;
        },
    };
}
