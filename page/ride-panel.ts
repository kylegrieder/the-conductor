import { RIDES } from '../shared/rides';
import { press } from './controls';
import { rideDetails } from './ride-details';
import { RIDE_FACTS, type RideFacts } from './ride-facts';
import { createPlayer } from './video-player';
import type { AppState, Store } from './store';

const SHORT_SCREEN = 480;

function find<T extends Element>(selector: string): T {
    const found = document.querySelector<T>(selector);
    if (!found) throw new Error(`Missing ${selector} for the ride details`);
    return found;
}

function element(tag: string, text: string): HTMLElement {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
}

function linkTo(label: string, href: string): HTMLElement {
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = `${label} (new tab)`;
    return link;
}

function write(node: HTMLElement, text = ''): void {
    if (node.textContent !== text) node.textContent = text;
    node.hidden = text === '';
}

export function showRide(store: Store<AppState>, calm: boolean): { stop(): void } {
    const panel = find<HTMLElement>('#ride');
    const title = find<HTMLElement>('#ride-title');
    const park = find<HTMLElement>('#park');
    const parts = {
        video: find<HTMLElement>('#ride-video'),
        about: find<HTMLElement>('#ride-about'),
        rows: find<HTMLElement>('#ride-rows'),
        fact: find<HTMLElement>('#ride-fact'),
        note: find<HTMLElement>('#ride-note'),
        links: find<HTMLElement>('#ride-links'),
    };
    let shown: string | undefined;
    let opener: Element | null = null;

    function paintRows(state: AppState): void {
        const ride = RIDES.find(({ id }) => id === state.ride);
        if (!ride) return;
        const { rows } = rideDetails(state, ride, RIDE_FACTS[ride.id]);
        const text = JSON.stringify(rows);
        // The clock ticks constantly, and rewriting the same words would reset a text selection.
        if (parts.rows.dataset.shown === text) return;
        parts.rows.dataset.shown = text;
        parts.rows.replaceChildren(
            ...rows.flatMap(([label, value]) => [element('dt', label), element('dd', value)]),
        );
    }

    function showVideo(facts: RideFacts | undefined): void {
        const { youtube, fullName } = facts ?? {};
        // A phone on its side has room for the waits or a video, and the card still links to one.
        const roomy = window.innerHeight > SHORT_SCREEN;
        parts.video.hidden = !youtube || !roomy;
        if (!youtube || !roomy) return parts.video.replaceChildren();
        // Visitors who asked for less motion start the video themselves.
        const video = { ...youtube, title: `Video of ${fullName}`, controls: true, plays: !calm };
        parts.video.replaceChildren(createPlayer(video));
    }

    function open(state: AppState): void {
        const ride = RIDES.find(({ id }) => id === state.ride);
        if (!ride) return;
        const facts = RIDE_FACTS[ride.id];
        title.textContent = facts?.fullName ?? ride.name;
        showVideo(facts);
        write(parts.about, facts?.about);
        write(parts.fact, facts?.fact);
        write(parts.note, facts?.openedNote);
        const { links } = rideDetails(state, ride, facts);
        parts.links.replaceChildren(...links.map(({ label, href }) => linkTo(label, href)));
        panel.scrollTop = 0;
        if (!panel.contains(document.activeElement)) opener = document.activeElement;
        title.focus({ preventScroll: true });
    }

    function update(state: AppState): void {
        const ride = state.panel === 'ride' ? state.ride : undefined;
        const hadFocus = panel.contains(document.activeElement);
        panel.hidden = ride === undefined;
        // A hidden player would go on playing.
        if (ride === undefined) parts.video.replaceChildren();
        if (ride !== undefined) paintRows(state);
        if (ride !== undefined && ride !== shown) open(state);
        // Hiding the focused panel drops keyboard visitors at the top of the page.
        if (ride === undefined && shown !== undefined && hadFocus) {
            if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
            // The label that opened this may have left the screen since.
            if (document.activeElement !== opener) park.focus({ preventScroll: true });
        }
        shown = ride;
    }

    const listeners = new AbortController();
    find<HTMLButtonElement>('#ride-close').addEventListener(
        'click',
        () => store.set(press(store.get(), 'ride')),
        { signal: listeners.signal },
    );
    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        stop() {
            listeners.abort();
            stopUpdates();
            panel.hidden = true;
            parts.video.replaceChildren();
        },
    };
}
