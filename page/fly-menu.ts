import type { Park } from '../shared/contract';
import { RIDES, type Ride } from '../shared/rides';
import { chooseRide } from './controls';
import type { AppState, Store } from './store';

interface Land {
    readonly land: string;
    readonly rides: readonly Ride[];
}

export function attractionsIn(park: Park): readonly Land[] {
    const here = RIDES.filter((ride) => ride.park === park);
    return [...new Set(here.map(({ land }) => land))]
        .toSorted((a, b) => a.localeCompare(b))
        .map((land) => ({
            land,
            rides: here
                .filter((ride) => ride.land === land)
                .toSorted((a, b) => a.name.localeCompare(b.name)),
        }));
}

// Choosing the same ride on the map closes it, but asking to fly there should always go.
export const flyToRide = (state: AppState, ride: string): Partial<AppState> => ({
    ...chooseRide({ ...state, panel: undefined }, ride),
    menu: undefined,
});

// Long enough to cross from the button to its list without the list closing.
const LINGER_MS = 260;
const PARKS = ['dl', 'dca'] as const;

function find(selector: string): HTMLElement {
    const node = document.querySelector<HTMLElement>(selector);
    if (!node) throw new Error(`Missing ${selector}`);
    return node;
}

function fill(list: HTMLElement, park: Park, choose: (ride: string) => void): void {
    const lands = attractionsIn(park).map(({ land, rides }) => {
        const section = document.createElement('section');
        const heading = document.createElement('h3');
        heading.textContent = land;
        const buttons = rides.map(({ id, name }) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = name;
            button.addEventListener('click', () => choose(id));
            return button;
        });
        section.append(heading, ...buttons);
        return section;
    });
    list.replaceChildren(...lands);
}

// Lists each park's attractions under its button, on hover or from the arrow beside it.
export function showFlyMenu(store: Store<AppState>): { stop(): void } {
    const listeners = new AbortController();
    const { signal } = listeners;
    let closing: ReturnType<typeof setTimeout> | undefined;
    const menus = PARKS.map((park) => ({
        park,
        button: find(`[data-press=${park}]`),
        arrow: find(`[aria-controls=${park}-rides]`),
        list: find(`#${park}-rides`),
    }));
    const isOpen = () => menus.find(({ list }) => !list.hidden);

    function open(wanted: Park | undefined): void {
        clearTimeout(closing);
        for (const { park, arrow, list } of menus) {
            list.hidden = park !== wanted;
            arrow.ariaExpanded = String(park === wanted);
        }
    }
    const choose = (ride: string) => {
        open(undefined);
        store.set(flyToRide(store.get(), ride));
    };

    for (const { park, button, arrow, list } of menus) {
        fill(list, park, choose);
        for (const node of [button, arrow, list]) {
            const enter = ({ pointerType }: PointerEvent) => {
                if (pointerType === 'mouse') open(park);
            };
            const leave = ({ pointerType }: PointerEvent) => {
                clearTimeout(closing);
                if (pointerType === 'mouse') closing = setTimeout(open, LINGER_MS, undefined);
            };
            node.addEventListener('pointerenter', enter, { signal });
            node.addEventListener('pointerleave', leave, { signal });
        }
        button.addEventListener('click', () => open(undefined), { signal });
        // A mouse has already opened the list by the time it presses the arrow.
        const toggle = (event: MouseEvent) => {
            const hovered = event instanceof PointerEvent && event.pointerType === 'mouse';
            open(list.hidden || hovered ? park : undefined);
        };
        arrow.addEventListener('click', toggle, { signal });
    }

    const pressOutside = ({ target }: PointerEvent) => {
        const inside = target instanceof Element && target.closest('#flights');
        if (!inside) open(undefined);
    };
    // Heard before the page's own Escape, which would close something else as well.
    const escape = (event: KeyboardEvent) => {
        const opened = isOpen();
        if (event.key !== 'Escape' || !opened) return;
        event.stopPropagation();
        const inside = opened.list.contains(document.activeElement);
        open(undefined);
        if (inside) opened.arrow.focus();
    };
    const tabOutside = ({ relatedTarget }: FocusEvent) => {
        if (relatedTarget instanceof Element && !relatedTarget.closest('#flights')) open(undefined);
    };
    document.addEventListener('pointerdown', pressOutside, { signal, capture: true });
    document.addEventListener('keydown', escape, { signal, capture: true });
    find('#flights').addEventListener('focusout', tabOutside, { signal });

    return {
        stop() {
            open(undefined);
            listeners.abort();
        },
    };
}
