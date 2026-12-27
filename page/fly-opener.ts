import type { Park } from '../shared/contract';

// Long enough to cross from a button to its list without the list closing.
const LINGER_MS = 260;
// Long enough to pass over the other park's button on the way there.
const SWITCH_MS = 150;

interface Doors {
    show(park: Park | undefined): void;
    // Whether the lists push the buttons below them down, instead of floating over the map.
    isFolded(): boolean;
    isHeld(): boolean;
}

export type Opener = ReturnType<typeof createOpener>;

// Decides which park's list of attractions is open.
export function createOpener({ show, isFolded, isHeld }: Doors) {
    let open: Park | undefined;
    let waiting: ReturnType<typeof setTimeout> | undefined;

    function set(next: Park | undefined): void {
        clearTimeout(waiting);
        if (next === open) return;
        open = next;
        show(next);
    }

    return {
        current: () => open,
        set,
        enter(park: Park): void {
            clearTimeout(waiting);
            if (isFolded()) return;
            if (open && open !== park) waiting = setTimeout(set, SWITCH_MS, park);
            else set(park);
        },
        leave(): void {
            clearTimeout(waiting);
            if (isFolded() || isHeld()) return;
            waiting = setTimeout(set, LINGER_MS, undefined);
        },
        // A hovering mouse has already opened the list by the time it presses the arrow.
        press(park: Park, hovering: boolean): void {
            const stays = open !== park || (hovering && !isFolded());
            set(stays ? park : undefined);
        },
    };
}
