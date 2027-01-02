import { isCurrent } from '../shared/ride-rows';
import { rememberChoice, restoredState } from './remembered-settings';
import { aboard, type RideAlongKey } from './ride-alongs';
import { DOWNTOWN, stationOf, type AreaName } from './scene/areas';
import { startsWithMusic, startsWithNoise } from './sound-start';
import { NO_ROUTE, PHONE_START, seesMickey, type AppState, type Store } from './store';
import { PHONE } from './view';
import { listenToVolumes, rememberedVolumes } from './volume';

export type Button =
    | 'dl'
    | 'dca'
    | 'downtown'
    | 'film'
    | 'music'
    | 'noise'
    | 'towers'
    | 'labels'
    | 'clips'
    | 'flat'
    | 'saver'
    | 'mickey'
    | 'fact'
    | 'hush'
    | 'intro'
    | 'open'
    | 'skip'
    | 'ask'
    | 'hood'
    | 'ride'
    | 'credits'
    | 'calendar'
    | 'records'
    | 'changes'
    | 'details'
    | 'slim'
    | 'menu'
    | 'filters'
    | 'replay'
    | 'bare';

// The page moves focus here, not the visitor, so no ring should appear until they press a key.
const QUIETLY = { preventScroll: true, focusVisible: false };
const SEEN = 'conductor:intro-seen';
const UNFLOWN = { ride: undefined, area: undefined, route: NO_ROUTE };

export function press(state: AppState, button: Button, calm = false): Partial<AppState> {
    switch (button) {
        case 'dl':
        case 'dca':
            return {
                ...UNFLOWN,
                park: state.park === button ? undefined : button,
                ...(state.panel === 'ride' && { panel: undefined }),
            };
        case 'downtown':
            return {
                ...UNFLOWN,
                park: undefined,
                area: state.area === DOWNTOWN ? undefined : DOWNTOWN,
                ...(state.panel === 'ride' && { panel: undefined }),
            };
        case 'film':
            return { film: !state.film };
        case 'music':
            return { music: !state.music };
        case 'noise':
            return { noise: !state.noise };
        case 'towers':
            return { towers: !state.towers };
        case 'labels':
            return { labels: !state.labels };
        case 'clips':
            return { clips: !state.clips };
        case 'flat':
            return { flat: !state.flat };
        case 'saver':
            return { saver: !state.saver };
        case 'mickey':
            return { mickey: !state.mickey, shy: false, telling: false };
        case 'fact':
            return { telling: true, facts: state.facts + 1 };
        case 'hush':
            return { telling: false };
        case 'intro':
            return {
                ...UNFLOWN,
                intro: 'card',
                panel: undefined,
                park: undefined,
                film: false,
                bare: false,
                towers: true,
                labels: true,
                mickey: !state.shy,
                telling: false,
                at: undefined,
                playing: undefined,
                watching: undefined,
            };
        case 'open':
            return { intro: calm ? 'none' : 'opening' };
        case 'skip':
            return { intro: 'none' };
        case 'ask':
            return state.panel === 'ask'
                ? { panel: undefined, route: NO_ROUTE, ...(state.shy && { telling: false }) }
                : { panel: 'ask', telling: false };
        case 'hood':
            return state.panel === 'hood'
                ? { panel: undefined }
                : { ...UNFLOWN, panel: 'hood', park: undefined, intro: 'none', telling: false };
        case 'credits':
        case 'calendar':
        case 'records':
        case 'changes':
            return {
                panel: state.panel === button ? undefined : button,
                route: NO_ROUTE,
                telling: false,
            };
        case 'ride':
            return { panel: undefined };
        case 'details':
            // Whoever has used the button decides from then on.
            return { details: !state.details, greeted: true };
        case 'slim':
            return { slim: !state.slim };
        case 'menu':
            return { menu: state.menu === 'main' ? undefined : 'main' };
        case 'filters':
            return { menu: state.menu === 'filters' ? undefined : 'filters' };
        case 'replay':
            return state.menu === 'replay'
                ? { menu: undefined }
                : { menu: 'replay', choosing: undefined };
        case 'bare':
            return state.bare
                ? { bare: false, riding: undefined }
                : {
                      bare: true,
                      riding: undefined,
                      intro: 'none',
                      panel: undefined,
                      route: NO_ROUTE,
                      telling: false,
                      menu: undefined,
                  };
    }
}

export const board = (state: AppState, riding: RideAlongKey): Partial<AppState> => ({
    ...(state.bare ? {} : press(state, 'bare')),
    riding,
});

export const keepsMenu = (button: Button): boolean =>
    ['film', 'music', 'noise', 'towers', 'labels', 'clips', 'mickey', 'flat', 'saver'].includes(
        button,
    );

export function chooseRide(state: AppState, ride: string): Partial<AppState> {
    if (state.panel === 'ride' && state.ride === ride) return press(state, 'ride');
    return {
        ...UNFLOWN,
        panel: 'ride',
        ride,
        area: stationOf(ride),
        park: undefined,
        flights: state.flights + 1,
        telling: false,
        menu: undefined,
    };
}

// Pressing a name on the map goes there even a second time, unless that closes its card.
export function chooseArea(
    state: AppState,
    { name, park, hasCard, ride }: Pick<AreaName, 'name' | 'park' | 'hasCard' | 'ride'>,
): Partial<AppState> {
    if (hasCard && state.panel === 'ride' && state.area === name) return press(state, 'ride');
    return {
        ...UNFLOWN,
        park,
        area: park ? undefined : name,
        flights: state.flights + 1,
        menu: undefined,
        ...(state.panel === 'ride' && { panel: undefined }),
        ...(hasCard && { panel: 'ride', telling: false, ride }),
    };
}

export const startsWithIntro = (isInvited: boolean, seen: () => boolean): boolean =>
    !isInvited && !seen();

// Browsers that block storage throw here, and simply show the intro each time.
function seenBefore(): boolean {
    try {
        const seen = localStorage.getItem(SEEN) !== null;
        localStorage.setItem(SEEN, 'yes');
        return seen;
    } catch {
        return false;
    }
}

const isOn = (state: AppState, button: Button): boolean =>
    button === state.park ||
    button === state.panel ||
    (button === 'downtown' && state.area === DOWNTOWN) ||
    (button === 'film' && state.film) ||
    (button === 'music' && state.music) ||
    (button === 'noise' && state.noise) ||
    (button === 'towers' && state.towers) ||
    (button === 'labels' && state.labels) ||
    (button === 'clips' && state.clips) ||
    (button === 'flat' && state.flat) ||
    (button === 'saver' && state.saver) ||
    (button === 'mickey' && state.mickey);

// Falls back to the menu's button, since a folded menu hides the one that was asked for.
function focusOn(
    buttons: readonly HTMLButtonElement[],
    wanted: HTMLElement | undefined,
    options?: FocusOptions,
): void {
    wanted?.focus(options);
    if (document.activeElement === wanted) return;
    buttons.find((node) => node.dataset.press === 'menu')?.focus(options);
}

const MENUS = '#menu, #controls, #filter-button, #filters, #replay-button, #replay-menu';

const openerOf = (buttons: readonly HTMLButtonElement[], panel: string) =>
    buttons.find((node) => node.getAttribute('aria-controls') === panel);

function listen(
    store: Store<AppState>,
    calm: boolean,
    signal: AbortSignal,
): readonly HTMLButtonElement[] {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-press]')];
    for (const node of buttons) {
        const button = node.dataset.press as Button;
        const click = () => {
            const { menu } = store.get();
            const stays = keepsMenu(button) ? menu : undefined;
            const change = press(store.get(), button, calm);
            rememberChoice(button, change);
            store.set({ menu: stays, ...change });
        };
        node.addEventListener('click', click, { signal });
    }
    const escape = ({ key }: KeyboardEvent) => {
        const { intro, panel, menu, telling, bare } = store.get();
        if (key !== 'Escape') return;
        if (intro !== 'none') return store.set(press(store.get(), 'skip'));
        if (bare) return store.set({ bare: false });
        if (menu) return store.set({ menu: undefined });
        if (telling) return store.set({ telling: false });
        if (panel === undefined) return;
        store.set(press(store.get(), panel));
        focusOn(buttons, openerOf(buttons, panel));
    };
    const pressOutside = ({ target }: PointerEvent) => {
        if (!store.get().menu) return;
        if (target instanceof Element && !target.closest(MENUS)) store.set({ menu: undefined });
    };
    for (const { name, opener, tray } of findMenus()) {
        const tabOutside = ({ relatedTarget }: FocusEvent) => {
            if (!(relatedTarget instanceof Element) || store.get().menu !== name) return;
            // Dragging the map takes the focus there.
            if (relatedTarget.id === 'park') return;
            if (relatedTarget !== opener && !tray.contains(relatedTarget))
                store.set({ menu: undefined });
        };
        tray.addEventListener('focusout', tabOutside, { signal });
    }
    document.addEventListener('keydown', escape, { signal });
    // The map keeps its touches to itself, so these are caught on the way down.
    document.addEventListener('pointerdown', pressOutside, { signal, capture: true });
    return buttons;
}

function findMenus() {
    return (
        [
            ['main', '#menu', '#controls'],
            ['filters', '#filter-button', '#filters'],
            ['replay', '#replay-button', '#replay-menu'],
        ] as const
    ).map(([name, button, panel]) => {
        const opener = document.querySelector<HTMLElement>(button);
        const tray = document.querySelector<HTMLElement>(panel);
        if (!opener || !tray) throw new Error(`Missing the ${name} menu`);
        return { name, opener, tray };
    });
}

function showBare(state: AppState): void {
    const { bare } = state;
    const { classList } = document.body;
    if (classList.contains('bare') === bare) return;
    const back = document.querySelector<HTMLElement>('#unbare');
    const wasFocused = document.activeElement === back;
    classList.toggle('bare', bare);
    // Aboard a ride there is another button, which gets off.
    if (back) back.hidden = !bare || aboard(state) !== undefined;
    // Whatever was pressed has just been hidden, and would take the focus with it.
    if (bare) back?.focus(QUIETLY);
    else if (wasFocused) document.querySelector<HTMLElement>('#filter-button')?.focus(QUIETLY);
}

function showCard(card: HTMLDialogElement | null, isWanted: boolean): void {
    if (!card || card.open === isWanted) return;
    if (!isWanted) return card.close();
    card.showModal();
    // The browser has just focused something here itself, with a ring round it.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    card.querySelector('button')?.focus(QUIETLY);
}

// Old or missing data must not be folded away with the rest.
export const isStale = ({ snapshot, now }: AppState): boolean =>
    !snapshot || !isCurrent(snapshot.updatedAt, now);

export function showControls(
    store: Store<AppState>,
    calm: boolean,
    // Whoever follows a shared link came for that view, and gets the intro another time.
    isInvited: boolean,
): { stop(): void } {
    const listeners = new AbortController();
    const buttons = listen(store, calm, listeners.signal);
    const card = document.querySelector<HTMLDialogElement>('#card');
    const skip = document.querySelector<HTMLElement>('#skip');
    const unfold = document.querySelector<HTMLElement>('#unfold');
    const slim = document.querySelector<HTMLElement>('#slim');
    const replay = buttons.find((node) => node.dataset.press === 'intro');
    const panels = [
        ...document.querySelectorAll('#ask, #hood, #credits, #calendar, #records, #changes'),
    ];
    const menus = findMenus();

    // Android's back button closes the card without pressing a key.
    const closed = () => {
        if (store.get().intro === 'card') store.set(press(store.get(), 'skip'));
    };
    card?.addEventListener('close', closed, { signal: listeners.signal });

    let wasOpening = false;
    store.set({
        ...(window.matchMedia(PHONE).matches && PHONE_START),
        ...restoredState(isInvited),
        music: startsWithMusic(),
        noise: startsWithNoise(),
        volumes: rememberedVolumes(),
    });
    listenToVolumes((name, volume) => {
        store.set({ volumes: { ...store.get().volumes, [name]: volume } });
    }, listeners.signal);
    let lastPanel: AppState['panel'];

    function show(state: AppState): void {
        const playing = state.intro !== 'none';
        const opening = state.intro === 'opening';
        const { activeElement } = document;
        const wasInside = activeElement === skip || card?.contains(activeElement);
        showCard(card, state.intro === 'card');
        // Hiding a focused button drops keyboard visitors at the top of the page.
        if (!playing && wasInside) focusOn(buttons, replay, QUIETLY);
        // The panel's own close button disappears with it, taking the focus along.
        const left = panels.find((panel) => panel.contains(document.activeElement));
        if (left && left.id !== state.panel) focusOn(buttons, openerOf(buttons, left.id));
        const folding = menus.find(({ opener, name }) => {
            return opener.ariaExpanded === 'true' && state.menu !== name;
        });
        if (folding?.tray.contains(document.activeElement)) folding.opener.focus(QUIETLY);
        // Each panel shows itself after this runs, and only a showing heading can take the focus.
        if (folding && state.panel !== undefined && state.panel !== lastPanel) {
            const heading = document.querySelector<HTMLElement>(`#${state.panel} h2`);
            queueMicrotask(() => heading?.focus(QUIETLY));
        }
        lastPanel = state.panel;
        for (const { opener, name } of menus) opener.ariaExpanded = String(state.menu === name);
        document.body.classList.toggle('credits', state.panel === 'credits');
        document.body.classList.toggle('folded', !state.details);
        document.body.classList.toggle('stale', isStale(state));
        if (unfold) unfold.ariaExpanded = String(state.details);
        document.body.classList.toggle('intro', playing);
        document.body.classList.toggle('no-mickey', !seesMickey(state));
        document.body.classList.toggle('slim', state.slim);
        if (slim) slim.ariaExpanded = String(!state.slim);
        document.body.classList.toggle('asking', state.panel === 'ask');
        document.body.classList.toggle('filmed', state.film);
        showBare(state);
        if (skip) skip.hidden = !opening;
        if (opening && !wasOpening) skip?.focus(QUIETLY);
        wasOpening = opening;
        for (const node of buttons) {
            if (!node.hasAttribute('aria-pressed')) continue;
            node.ariaPressed = String(isOn(state, node.dataset.press as Button));
        }
    }

    const stopUpdates = store.subscribe(show);
    if (startsWithIntro(isInvited, seenBefore)) store.set({ intro: 'card' });
    show(store.get());
    return {
        stop() {
            listeners.abort();
            store.set({
                intro: 'none',
                film: false,
                music: false,
                noise: false,
                bare: false,
                towers: true,
                labels: true,
                clips: true,
                flat: false,
                mickey: true,
                telling: false,
                at: undefined,
                playing: undefined,
                watching: undefined,
                panel: undefined,
                menu: undefined,
                ...UNFLOWN,
            });
            stopUpdates();
        },
    };
}
