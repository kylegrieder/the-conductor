import type { Park } from '../shared/contract';
import { aboard, isRideAlong, rideAlongs } from './ride-alongs';
import type { AppState, Store } from './store';

const QUIETLY = { preventScroll: true, focusVisible: false };

function find<T extends Element>(selector: string): T {
    const found = document.querySelector<T>(selector);
    if (!found) throw new Error(`Missing ${selector} for riding along`);
    return found;
}

function groupOf(label: string, park: Park): HTMLOptGroupElement {
    const group = document.createElement('optgroup');
    group.label = label;
    const rides = rideAlongs().filter(([, along]) => along.park === park);
    const options = rides.map(([key, { name }]) => new Option(name, key));
    group.append(...options.sort((a, b) => a.text.localeCompare(b.text)));
    return group;
}

// What stays on the screen aboard a ride: another ride to choose, and the way off.
export function showRideHud(store: Store<AppState>): { stop(): void } {
    const hud = find<HTMLElement>('#aboard');
    const choice = find<HTMLSelectElement>('#aboard-ride');
    const leave = find<HTMLButtonElement>('#aboard-leave');
    const listeners = new AbortController();
    const { signal } = listeners;
    choice.replaceChildren(groupOf('Disneyland', 'dl'), groupOf('California Adventure', 'dca'));
    choice.addEventListener(
        'change',
        () => {
            if (isRideAlong(choice.value)) store.set({ riding: choice.value });
        },
        { signal },
    );
    leave.addEventListener('click', () => store.set({ bare: false, riding: undefined }), {
        signal,
    });

    function update(state: AppState): void {
        const riding = aboard(state);
        const [starts, ends] = [riding && hud.hidden, !riding && !hud.hidden];
        const hadFocus = hud.contains(document.activeElement);
        hud.hidden = !riding;
        if (riding) choice.value = riding;
        if (starts) leave.focus(QUIETLY);
        if (ends && hadFocus) find<HTMLElement>('#park').focus(QUIETLY);
    }

    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        stop() {
            listeners.abort();
            stopUpdates();
            hud.hidden = true;
        },
    };
}
