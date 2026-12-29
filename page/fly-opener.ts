import type { Park } from '../shared/contract';

export type Door = Park | 'downtown';

// Long enough to cross from a button to its list without the list closing.
const LINGER_MS = 260;
// Long enough to pass over another button on the way there.
const SWITCH_MS = 150;

interface Doors {
    show(door: Door | undefined): void;
    // Whether the lists push the buttons below them down, instead of floating over the map.
    isFolded(): boolean;
    isHeld(): boolean;
}

export type Opener = ReturnType<typeof createOpener>;

// Decides which list of places to fly to is open.
export function createOpener({ show, isFolded, isHeld }: Doors) {
    let open: Door | undefined;
    let waiting: ReturnType<typeof setTimeout> | undefined;

    function set(next: Door | undefined): void {
        clearTimeout(waiting);
        if (next === open) return;
        open = next;
        show(next);
    }

    return {
        current: () => open,
        set,
        enter(door: Door): void {
            clearTimeout(waiting);
            if (isFolded()) return;
            if (open && open !== door) waiting = setTimeout(set, SWITCH_MS, door);
            else set(door);
        },
        leave(): void {
            clearTimeout(waiting);
            if (isFolded() || isHeld()) return;
            waiting = setTimeout(set, LINGER_MS, undefined);
        },
        // A hovering mouse has already opened the list by the time it presses the arrow.
        press(door: Door, hovering: boolean): void {
            const stays = open !== door || (hovering && !isFolded());
            set(stays ? door : undefined);
        },
    };
}
