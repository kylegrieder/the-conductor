import type { PerspectiveCamera } from 'three';

import { createClipCard } from './clip-card';
import { showRideHud } from './ride-hud';
import { showControls } from './controls';
import { showFlyMenu } from './fly-menu';
import { startGreeting } from './greeting';
import { openGuideDoor } from './guide-door';
import { showHood } from './hood-panel';
import { endLoading } from './loading';
import { unpackMap } from './map/packed-map';
import mapUrl from './map/resort.json?url';
import type { ResortMap } from './map/types';
import { openPark } from './open-park';
import {
    askMickey,
    CHANGES,
    CROWD_CALENDAR,
    MICKEYS_FACTS,
    RECORD_BOOK,
    RIDE_DETAILS,
    showLater,
} from './show-later';
import { momentFrom } from './moment';
import { openMoment, showShare } from './share';
import { startSound } from './sound';
import { aboard } from './ride-alongs';
import type { AppState, Store } from './store';
import { chooseView } from './view';

const MAP_TIMEOUT_MS = 20_000;
const STOPPED = 'The 3D park stopped working, so here are the waits as a list.';

function byId<T extends HTMLElement>(id: string, kind: new () => T): T {
    const found = document.getElementById(id);
    if (!(found instanceof kind)) throw new Error(`Missing element #${id}`);
    return found;
}

function has3d(): boolean {
    const context = document.createElement('canvas').getContext('webgl2');
    // Browsers allow only a few live contexts, so the test one is given back.
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
}

function showSwitch(label: string, href: string): void {
    const link = byId('switch', HTMLAnchorElement);
    link.textContent = label;
    link.href = href;
    byId('views', HTMLElement).hidden = false;
}

function showNote(text: string): void {
    const note = byId('note', HTMLElement);
    // Screen readers only announce a change inside a line that is already showing.
    note.hidden = text === '';
    note.textContent = text;
}

function showOwnNote(text: string): () => void {
    showNote(text);
    return () => {
        if (byId('note', HTMLElement).textContent === text) showNote('');
    };
}

function setParkVisible(visible: boolean): void {
    document.body.classList.toggle('park-view', visible);
    byId('park', HTMLCanvasElement).hidden = !visible;
    byId('labels', HTMLElement).hidden = !visible;
    byId('places', HTMLElement).hidden = !visible;
    byId('windows', HTMLElement).hidden = !visible;
    byId('controls', HTMLElement).hidden = !visible;
    byId('filter-button', HTMLElement).hidden = !visible;
    byId('mickey', HTMLElement).hidden = !visible;
    byId('timeline', HTMLElement).hidden = !visible;
    byId('crowd-note', HTMLElement).hidden = !visible;
    byId('map-credit', HTMLElement).hidden = !visible;
}

const PARK_PARTS =
    '#park, #labels, #places, #windows, #clip, #menu, #controls, #filter-button, #filters, #unbare, #aboard, #mickey, #bubble, #timeline, #credits, #card';
const focusInPark = () => document.activeElement?.closest(PARK_PARTS) != null;

function fallBack(wasFocused: boolean): void {
    endLoading('once');
    setParkVisible(false);
    showNote(STOPPED);
    showSwitch('Try the 3D park again', '/');
    // Keyboard visitors would otherwise be sent back to the top of the page.
    if (wasFocused) byId('switch', HTMLAnchorElement).focus();
}

async function loadMap(): Promise<ResortMap> {
    const response = await fetch(mapUrl, { signal: AbortSignal.timeout(MAP_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`The map answered ${response.status}`);
    return unpackMap(await response.json());
}

const loadParts = () => Promise.all([import('./scene'), import('./timeline-view'), loadMap()]);
type Parts = ReturnType<typeof loadParts>;

function openParkOver(store: Store<AppState>, parts: Parts): Promise<void> {
    showSwitch('List view', '/?view=list');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const moment = momentFrom(window.location.search);
    const controls = showControls(store, calm, moment !== undefined);
    const flyMenu = showFlyMenu(store);
    const rideHud = showRideHud(store);
    const sound = startSound(store);
    const hood = showHood(store, calm);
    const clips = createClipCard(calm);
    let timeline: { stop(): void } | undefined;
    let stopDoor: (() => void) | undefined;
    let guide: { stop(): void } | undefined;
    let ride: { stop(): void } | undefined;
    let greeting: { stop(): void } | undefined;
    let bubble: { stop(): void } | undefined;
    let calendar: { stop(): void } | undefined;
    let records: { stop(): void } | undefined;
    let changes: { stop(): void } | undefined;
    let share: { stop(): void } | undefined;
    let visit: { stop(): void } | undefined;
    let devTools: { stop(): void } | undefined;
    let gone = false;
    // Asked before anything is taken away, because removing a control drops its focus.
    let wasFocused = false;
    const noteFocus = () => {
        wasFocused ||= focusInPark();
    };
    const giveUp = () => {
        gone = true;
        noteFocus();
        devTools?.stop();
        share?.stop();
        visit?.stop();
        controls.stop();
        flyMenu.stop();
        rideHud.stop();
        sound.stop();
        timeline?.stop();
        stopDoor?.();
        guide?.stop();
        ride?.stop();
        greeting?.stop();
        bubble?.stop();
        calendar?.stop();
        records?.stop();
        changes?.stop();
        hood.stop();
        clips.stop();
        fallBack(wasFocused);
    };
    return openPark({
        load: () => parts,
        show() {
            showNote('');
            setParkVisible(true);
        },
        async start([{ startPark }, { showTimeline }, map]) {
            timeline = showTimeline(store, calm);
            const door = openGuideDoor();
            stopDoor = door.stop;
            guide = showLater(store, askMickey(door.status, calm), showNote);
            ride = showLater(store, RIDE_DETAILS, showNote);
            bubble = showLater(store, MICKEYS_FACTS, showNote);
            calendar = showLater(store, CROWD_CALENDAR, showNote);
            records = showLater(store, RECORD_BOOK, showNote);
            changes = showLater(store, CHANGES, showNote);
            const stage = await startPark({
                canvas: byId('park', HTMLCanvasElement),
                labels: byId('labels', HTMLElement),
                places: byId('places', HTMLElement),
                windows: byId('windows', HTMLElement),
                clips,
                map,
                store,
                calm,
                spot: byId('mickey', HTMLElement),
                tunnel: byId('tunnel', HTMLElement),
                onFailing: noteFocus,
                onLost: giveUp,
                onOpen() {
                    endLoading('gently');
                    // The map's credit has to be seen, so its time starts with the park.
                    greeting = startGreeting(
                        store,
                        () => document.activeElement?.closest('main > p') instanceof Element,
                    );
                },
                onFigures: hood.show,
            });
            const { orbit, flyTo, camera } = stage.viewer;
            if (!gone) {
                sound.follow(() => {
                    const { x, z } = camera.position;
                    // Aboard a ride the camera has left the spot that the viewer looks at.
                    if (aboard(store.get())) return { x, z, distance: 0, turn: turnOf(camera) };
                    return orbit();
                }, map.rides);
                share = showShare(store, orbit);
                if (moment) visit = openMoment(store, moment, flyTo, showOwnNote);
            }
            // Only previews and local runs set this, and elsewhere the build drops the tools.
            if (import.meta.env.VITE_DEV_TOOLS) {
                void import('./dev/dev-tools').then(({ startDevTools }) => {
                    if (!gone) devTools = startDevTools(store, stage, map);
                });
            }
        },
        fallBack: giveUp,
    });
}

// Which way is right goes by the first column of where the camera stands.
const turnOf = ({ matrixWorld: { elements } }: PerspectiveCamera): number =>
    Math.atan2(-(elements[2] ?? 0), elements[0] ?? 1);

export function showView(store: Store<AppState>): void {
    const { search } = window.location;
    // Ordinary visitors to the list shouldn't start the graphics hardware just to test it.
    const wantsPark = chooseView(search, true).view === 'park';
    // Checking for 3D holds up the page, so what the park needs is on its way by then.
    const parts = wantsPark ? loadParts() : undefined;
    // Whoever opens the park hears of a failure, and nobody else needs to.
    parts?.catch(() => {});
    const { view, note } = chooseView(search, wantsPark && has3d());
    showNote(note);
    if (view === 'park' && parts) {
        void openParkOver(store, parts);
        return;
    }
    endLoading('once');
    if (!note) showSwitch('3D park', '/');
}
