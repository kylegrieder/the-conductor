import '@fontsource/limelight/latin-400.css';
import '@fontsource/josefin-sans/latin-400.css';
import '@fontsource/josefin-sans/latin-600.css';
import '../style.css';
import './1955.css';

import mapUrl from '../map/1955.json?url';
import { unpackMap } from '../map/packed-map';
import { fillCard, fillList } from './card';
import { showEffects, type Effects } from './effects';
import { clockAt, momentAt, OPENING_MINUTE } from './last-day';
import type { OldPark } from './old-park';
import type { OldScene } from './old-scene';

const MAP_TIMEOUT_MS = 20_000;
const NO_3D = "This browser can't show the 3D park, so here is what stood in it.";
const STOPPED = 'The 3D park stopped working, so here is what stood in it.';

function byId<T extends HTMLElement>(id: string, kind: new () => T): T {
    const found = document.getElementById(id);
    if (!(found instanceof kind)) throw new Error(`Missing element #${id}`);
    return found;
}

const canvas = byId('park', HTMLCanvasElement);
const places = byId('places', HTMLElement);
const card = byId('ride', HTMLElement);
const slider = byId('time', HTMLInputElement);
const loading = byId('loading', HTMLElement);
const note = byId('note', HTMLElement);
const filters = byId('filter-button', HTMLElement);
let effects: Effects | undefined;

function has3d(): boolean {
    const context = document.createElement('canvas').getContext('webgl2');
    // Browsers allow only a few live contexts, so the test one is given back.
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
}

function setParkVisible(visible: boolean): void {
    document.body.classList.toggle('park-view', visible);
    const parts = [canvas, places, filters, byId('timeline', HTMLElement)];
    for (const part of parts) part.hidden = !visible;
}

function showListOnly(why: string): void {
    effects?.stop();
    loading.hidden = true;
    card.hidden = true;
    setParkVisible(false);
    note.hidden = false;
    note.textContent = why;
}

async function loadPark(): Promise<OldPark> {
    const response = await fetch(mapUrl, { signal: AbortSignal.timeout(MAP_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`The map answered ${response.status}`);
    return unpackMap<OldPark>(await response.json());
}

function showClock(): void {
    const clock = clockAt(slider.valueAsNumber);
    byId('clock', HTMLElement).textContent = clock;
    slider.ariaValueText = clock;
}

async function openPark(): Promise<void> {
    setParkVisible(true);
    slider.valueAsNumber = OPENING_MINUTE;
    showClock();
    let scene: OldScene | undefined;
    const { film, ...menu } = showEffects(momentAt(OPENING_MINUTE), (on) => scene?.setFilm(on));
    effects = { film, ...menu };
    const choose = (id: string) => {
        fillCard(card, id);
        scene?.flyTo(id);
    };
    const close = () => {
        if (card.hidden) return;
        card.hidden = true;
        canvas.focus({ preventScroll: true });
    };
    slider.addEventListener('input', () => {
        showClock();
        scene?.setMoment(momentAt(slider.valueAsNumber));
        menu.setMoment(momentAt(slider.valueAsNumber));
    });
    byId('close-card', HTMLElement).addEventListener('click', close);
    document.addEventListener('keydown', ({ key }) => {
        if (key === 'Escape' && !menu.close()) close();
    });
    const [{ startScene }, park] = await Promise.all([import('./old-scene'), loadPark()]);
    scene = await startScene({
        ...{ canvas, places, park, onChoose: choose },
        calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        moment: momentAt(slider.valueAsNumber),
        film: film(),
        onDistance: menu.setDistance,
        onOpen: () => loading.classList.add('done'),
        onLost: () => showListOnly(STOPPED),
    });
    // Either may have been changed while the park was being built.
    scene.setMoment(momentAt(slider.valueAsNumber));
    scene.setFilm(film());
}

fillList(byId('list', HTMLElement));
if (has3d())
    openPark().catch((error: unknown) => {
        showListOnly(STOPPED);
        throw new Error('The park of 1955 could not open', { cause: error });
    });
else showListOnly(NO_3D);
