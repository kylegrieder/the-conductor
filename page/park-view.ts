import mapUrl from './map/resort.json?url';
import type { ResortMap } from './map/types';
import type { AppState, Store } from './store';
import { chooseView } from './view';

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
    note.textContent = text;
    note.hidden = text === '';
}

function setParkVisible(visible: boolean): void {
    document.body.classList.toggle('park-view', visible);
    byId('park', HTMLCanvasElement).hidden = !visible;
    byId('map-credit', HTMLElement).hidden = !visible;
}

function fallBack(): void {
    setParkVisible(false);
    showNote(STOPPED);
    showSwitch('Try the 3D park again', '/?view=park');
}

async function loadMap(): Promise<ResortMap> {
    const response = await fetch(mapUrl);
    if (!response.ok) throw new Error(`The map answered ${response.status}`);
    return (await response.json()) as ResortMap;
}

async function openPark(store: Store<AppState>): Promise<void> {
    setParkVisible(true);
    showSwitch('List view', '/?view=list');
    try {
        const [{ startPark }, map] = await Promise.all([import('./scene'), loadMap()]);
        startPark({
            canvas: byId('park', HTMLCanvasElement),
            map,
            store,
            calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            onLost: fallBack,
        });
    } catch (error) {
        fallBack();
        throw new Error('The 3D park could not start', { cause: error });
    }
}

export function showView(store: Store<AppState>): void {
    const { search } = window.location;
    const { view, note } = chooseView(search, has3d());
    showNote(note);
    if (view === 'park') void openPark(store);
    // The unfinished park is only linked for people who came looking for it.
    else if (new URLSearchParams(search).has('view') && !note) {
        showSwitch('3D park', '/?view=park');
    }
}
