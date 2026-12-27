import type { Park } from '../shared/contract';
import { RIDES, type Ride } from '../shared/rides';
import { chooseRide } from './controls';
import { createOpener, type Opener } from './fly-opener';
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

interface Menu {
    readonly park: Park;
    readonly button: HTMLElement;
    readonly arrow: HTMLElement;
    readonly list: HTMLElement;
}

function listenTo({ park, button, arrow, list }: Menu, opener: Opener, signal: AbortSignal): void {
    for (const node of [button, arrow, list]) {
        const enter = ({ pointerType }: PointerEvent) => {
            if (pointerType === 'mouse') opener.enter(park);
        };
        const leave = ({ pointerType }: PointerEvent) => {
            if (pointerType === 'mouse') opener.leave();
        };
        node.addEventListener('pointerenter', enter, { signal });
        node.addEventListener('pointerleave', leave, { signal });
    }
    button.addEventListener('click', () => opener.set(undefined), { signal });
    // Remembered from the press, because not every browser says what made a click.
    let mouse = false;
    const press = ({ pointerType }: PointerEvent) => void (mouse = pointerType === 'mouse');
    const toggle = () => {
        opener.press(park, mouse);
        mouse = false;
    };
    arrow.addEventListener('pointerdown', press, { signal });
    arrow.addEventListener('keydown', () => void (mouse = false), { signal });
    arrow.addEventListener('click', toggle, { signal });
}

// Closes the lists for whatever happens elsewhere on the page.
function listenOutside(
    menus: readonly Menu[],
    opener: Opener,
    isFolded: () => boolean,
    signal: AbortSignal,
): void {
    // Closing a list in the folded menu would move the button that is being pressed.
    const isInside = (target: EventTarget | null) =>
        target instanceof Element && target.closest(isFolded() ? '#controls' : '#flights') !== null;
    const pressOutside = ({ target }: PointerEvent) => {
        if (!isInside(target)) opener.set(undefined);
    };
    const tabOutside = ({ relatedTarget }: FocusEvent) => {
        if (relatedTarget && !isInside(relatedTarget)) opener.set(undefined);
    };
    // Heard before the page's own Escape, which would close something else as well.
    const escape = (event: KeyboardEvent) => {
        const opened = menus.find(({ park }) => park === opener.current());
        if (event.key !== 'Escape' || !opened) return;
        event.stopPropagation();
        const inside = opened.list.contains(document.activeElement);
        opener.set(undefined);
        if (inside) opened.arrow.focus();
    };
    document.addEventListener('pointerdown', pressOutside, { signal, capture: true });
    document.addEventListener('keydown', escape, { signal, capture: true });
    find('#flights').addEventListener('focusout', tabOutside, { signal });
}

// Lists each park's attractions under its button, on hover or from the arrow beside it.
export function showFlyMenu(store: Store<AppState>): { stop(): void } {
    const listeners = new AbortController();
    const { signal } = listeners;
    const menus: readonly Menu[] = PARKS.map((park) => ({
        park,
        button: find(`[data-press=${park}]`),
        arrow: find(`[aria-controls=${park}-rides]`),
        list: find(`#${park}-rides`),
    }));
    const isFolded = () => menus.some(({ list }) => getComputedStyle(list).position === 'static');
    const opener = createOpener({
        show(wanted) {
            for (const { park, arrow, list } of menus) {
                list.hidden = park !== wanted;
                arrow.ariaExpanded = String(park === wanted);
            }
        },
        isFolded,
        isHeld: () => menus.some(({ list }) => list.contains(document.activeElement)),
    });
    const choose = (ride: string) => {
        opener.set(undefined);
        store.set(flyToRide(store.get(), ride));
    };
    for (const menu of menus) {
        fill(menu.list, menu.park, choose);
        listenTo(menu, opener, signal);
    }
    listenOutside(menus, opener, isFolded, signal);
    let { menu } = store.get();
    const stopUpdates = store.subscribe((state) => {
        if (menu && !state.menu) opener.set(undefined);
        ({ menu } = state);
    });

    return {
        stop() {
            opener.set(undefined);
            stopUpdates();
            listeners.abort();
        },
    };
}
