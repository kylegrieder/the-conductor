import type { Park } from '../shared/contract';
import { RIDES, type Ride } from '../shared/rides';
import { chooseArea, chooseRide } from './controls';
import { createOpener, type Door, type Opener } from './fly-opener';
import { AREAS, DOWNTOWN } from './scene/areas';
import type { AppState, Store } from './store';

interface Land<Entry = Ride> {
    readonly land: string;
    readonly rides: readonly Entry[];
}
type Entry = Pick<Ride, 'id' | 'name'>;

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

const entry = (name: string): Entry => ({ id: name, name });

// Places that are not attractions go by their names on the map.
export const DOWNTOWN_PLACES: readonly Land<Entry>[] = [
    { land: DOWNTOWN, rides: ['Lawn Pavilion & LIVE! Stage', 'World of Disney'].map(entry) },
    {
        land: 'Hotels',
        rides: AREAS.filter(({ hasCard, ride }) => hasCard && !ride).map(({ name }) => entry(name)),
    },
];

// Pressing a hotel's name again closes its card, but asking to fly there should always go.
export function flyToPlace(state: AppState, name: string): Partial<AppState> {
    const area = AREAS.find((each) => each.name === name);
    if (!area) return {};
    return {
        ...(state.panel === 'ride' && { panel: undefined }),
        ...chooseArea({ ...state, panel: undefined }, area),
    };
}

function find(selector: string): HTMLElement {
    const node = document.querySelector<HTMLElement>(selector);
    if (!node) throw new Error(`Missing ${selector}`);
    return node;
}

function fill(list: HTMLElement, groups: readonly Land<Entry>[], choose: (id: string) => void) {
    const lands = groups.map(({ land, rides }) => {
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
    readonly door: Door;
    readonly button: HTMLElement;
    readonly arrow: HTMLElement;
    readonly list: HTMLElement;
}

function listenTo({ door, button, arrow, list }: Menu, opener: Opener, signal: AbortSignal): void {
    for (const node of [button, arrow, list]) {
        const enter = ({ pointerType }: PointerEvent) => {
            if (pointerType === 'mouse') opener.enter(door);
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
        opener.press(door, mouse);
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
        const opened = menus.find(({ door }) => door === opener.current());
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

function findMenu(door: Door): Menu {
    return {
        door,
        button: find(`[data-press=${door}]`),
        arrow: find(`[aria-controls=${door}-rides]`),
        list: find(`#${door}-rides`),
    };
}

// Lists what there is to fly to under each button, on hover or from the arrow beside it.
export function showFlyMenu(store: Store<AppState>): { stop(): void } {
    const listeners = new AbortController();
    const { signal } = listeners;
    const menus = (['dl', 'dca', 'downtown'] as const).map(findMenu);
    const isFolded = () => menus.some(({ list }) => getComputedStyle(list).position === 'static');
    const opener = createOpener({
        show(wanted) {
            for (const { door, arrow, list } of menus) {
                list.hidden = door !== wanted;
                arrow.ariaExpanded = String(door === wanted);
            }
        },
        isFolded,
        isHeld: () => menus.some(({ list }) => list.contains(document.activeElement)),
    });
    for (const menu of menus) {
        const { door, list } = menu;
        const isPark = door !== 'downtown';
        fill(list, isPark ? attractionsIn(door) : DOWNTOWN_PLACES, (id) => {
            // Hiding the list would drop the keyboard's place where no card opens to take it.
            if (list.contains(document.activeElement)) menu.arrow.focus({ preventScroll: true });
            opener.set(undefined);
            store.set((isPark ? flyToRide : flyToPlace)(store.get(), id));
        });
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
