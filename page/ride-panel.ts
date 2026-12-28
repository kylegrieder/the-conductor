import { RIDES } from '../shared/rides';
import { board, press } from './controls';
import { rideAlongOf } from './ride-alongs';
import { HOTEL_FACTS, type HotelFacts } from './hotel-facts';
import { hotelDetails, rideDetails, type RideDetails } from './ride-details';
import { RIDE_FACTS, type RideFacts } from './ride-facts';
import { startRideData } from './ride-data-feed';
import { paintAhead, paintRecord } from './ride-outlook';
import { laneRow, outlookOf, recordOf } from './ride-prospects';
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

interface Subject {
    readonly key: string;
    readonly title: string;
    readonly facts: Omit<HotelFacts, 'rooms' | 'style' | 'dining'> | RideFacts | undefined;
    details(hasPlayer: boolean): RideDetails;
}

// The ride or the hotel that the card is about.
export function subjectOf(state: AppState): Subject | undefined {
    if (state.panel !== 'ride') return undefined;
    const ride = RIDES.find(({ id }) => id === state.ride);
    if (ride) {
        const facts = RIDE_FACTS[ride.id];
        const title = facts?.fullName ?? ride.name;
        const details = (hasPlayer: boolean) => rideDetails(state, ride, facts, hasPlayer);
        return { key: ride.id, title, facts, details };
    }
    const facts = state.area === undefined ? undefined : HOTEL_FACTS[state.area];
    if (!facts || state.area === undefined) return undefined;
    const details = (hasPlayer: boolean) => hotelDetails(facts, hasPlayer);
    return { key: state.area, title: facts.fullName, facts, details };
}

export function showRide(store: Store<AppState>): { stop(): void } {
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
        ahead: find<HTMLElement>('#ride-ahead'),
        record: find<HTMLElement>('#ride-record'),
        source: find<HTMLElement>('#ride-source'),
        along: find<HTMLButtonElement>('#ride-along'),
    };
    const rideData = startRideData(() => update(store.get()));
    // The trains stand still for visitors who asked for less motion.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shown: string | undefined;
    let opener: Element | null = null;

    function paintProspects({ key }: Subject, now: number): void {
        const data = rideData.latest();
        const outlook = outlookOf(data, key, now);
        const record = recordOf(data, key, now);
        paintAhead(parts.ahead, outlook);
        paintRecord(parts.record, record);
        parts.source.hidden = !outlook && !record;
    }

    function paintRows({ key, details }: Subject, now: number): void {
        const [wait, ...others] = details(true).rows;
        const rows = [wait, ...laneRow(rideData.latest(), key, now), ...others].filter(
            (row) => row !== undefined,
        );
        const text = JSON.stringify(rows);
        // The clock ticks constantly, and rewriting the same words would reset a text selection.
        if (parts.rows.dataset.shown === text) return;
        parts.rows.dataset.shown = text;
        parts.rows.replaceChildren(
            ...rows.flatMap(([label, value]) => [element('dt', label), element('dd', value)]),
        );
    }

    function showVideo(facts: Subject['facts']): void {
        const { youtube, fullName } = facts ?? {};
        // A phone on its side has room for the waits or a video, so there the card links to one instead.
        const roomy = window.innerHeight > SHORT_SCREEN;
        parts.video.hidden = !youtube || !roomy;
        if (!youtube || !roomy) return parts.video.replaceChildren();
        const video = { ...youtube, title: `Video of ${fullName}` };
        parts.video.replaceChildren(createPlayer(video));
    }

    function open({ key, title: name, facts, details }: Subject): void {
        title.textContent = name;
        parts.along.hidden = calm || rideAlongOf(key) === undefined;
        showVideo(facts);
        write(parts.about, facts?.about);
        write(parts.fact, facts?.fact);
        write(parts.note, facts?.openedNote);
        const { links } = details(!parts.video.hidden);
        parts.links.hidden = links.length === 0;
        parts.links.replaceChildren(...links.map(({ label, href }) => linkTo(label, href)));
        panel.scrollTop = 0;
        if (!panel.contains(document.activeElement)) opener = document.activeElement;
        title.focus({ preventScroll: true });
    }

    function update(state: AppState): void {
        const subject = subjectOf(state);
        const hadFocus = panel.contains(document.activeElement);
        panel.hidden = !subject;
        // A hidden player would go on playing.
        if (!subject) parts.video.replaceChildren();
        if (subject) {
            rideData.want();
            paintRows(subject, state.now);
            paintProspects(subject, state.now);
        }
        if (subject && subject.key !== shown) open(subject);
        // Hiding the focused panel drops keyboard visitors at the top of the page.
        if (!subject && shown !== undefined && hadFocus) {
            if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
            // The label that opened this may have left the screen since.
            if (document.activeElement !== opener) park.focus({ preventScroll: true });
        }
        shown = subject?.key;
    }

    const listeners = new AbortController();
    find<HTMLButtonElement>('#ride-close').addEventListener(
        'click',
        () => store.set(press(store.get(), 'ride')),
        { signal: listeners.signal },
    );
    parts.along.addEventListener(
        'click',
        () => {
            const along = rideAlongOf(store.get().ride);
            if (along) store.set(board(store.get(), along));
        },
        { signal: listeners.signal },
    );
    const stopUpdates = store.subscribe(update);
    update(store.get());
    return {
        stop() {
            listeners.abort();
            rideData.stop();
            stopUpdates();
            panel.hidden = true;
            parts.video.replaceChildren();
        },
    };
}
