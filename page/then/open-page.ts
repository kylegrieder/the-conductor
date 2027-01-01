import type { Ear } from '../listening';
import type { Era } from './era';
import type { OldScene } from './old-scene';

const MAP_TIMEOUT_MS = 20_000;
const NO_3D = "This browser can't show the 3D park, so here is what stood in it.";
const STOPPED = 'The 3D park stopped working, so here is what stood in it.';

export function byId<T extends HTMLElement>(id: string, kind: new () => T): T {
    const found = document.getElementById(id);
    if (!(found instanceof kind)) throw new Error(`Missing element #${id}`);
    return found;
}

export async function loadMap(url: string): Promise<unknown> {
    const response = await fetch(url, { signal: AbortSignal.timeout(MAP_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`The map answered ${response.status}`);
    return response.json();
}

// The film and the music that a year offers, if it offers any.
export interface Effects {
    film(): boolean;
    close(): boolean;
    stop(): void;
    setMoment(ms: number): void;
    setEar(ear: Ear): void;
}

export interface OldPage {
    readonly year: number;
    readonly openingMinute: number;
    momentAt(minute: number): number;
    clockAt(minute: number): string;
    fillCard(card: HTMLElement, id: string): void;
    fillList(host: HTMLElement): void;
    showEffects?(moment: number, onFilm: (on: boolean) => void): Effects;
    loadEra(): Promise<Era>;
}

function has3d(): boolean {
    const context = document.createElement('canvas').getContext('webgl2');
    // Browsers allow only a few live contexts, so the test one is given back.
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
}

function createParts() {
    return {
        canvas: byId('park', HTMLCanvasElement),
        places: byId('places', HTMLElement),
        card: byId('ride', HTMLElement),
        slider: byId('time', HTMLInputElement),
        timeline: byId('timeline', HTMLElement),
        loading: byId('loading', HTMLElement),
        note: byId('note', HTMLElement),
        filters: document.getElementById('filter-button'),
    };
}
type Parts = ReturnType<typeof createParts>;

function setParkVisible({ canvas, places, timeline, filters }: Parts, visible: boolean): void {
    document.body.classList.toggle('park-view', visible);
    for (const part of [canvas, places, timeline, filters]) if (part) part.hidden = !visible;
}

async function openPark(page: OldPage, parts: Parts, onLost: (effects?: Effects) => void) {
    const { canvas, places, card, slider, loading } = parts;
    const momentNow = () => page.momentAt(slider.valueAsNumber);
    const showClock = () => {
        const clock = page.clockAt(slider.valueAsNumber);
        byId('clock', HTMLElement).textContent = clock;
        slider.ariaValueText = clock;
    };
    setParkVisible(parts, true);
    slider.valueAsNumber = page.openingMinute;
    showClock();
    let scene: OldScene | undefined;
    const effects = page.showEffects?.(momentNow(), (on) => scene?.setFilm(on));
    const film = () => effects?.film() ?? false;
    const close = () => {
        if (card.hidden) return;
        card.hidden = true;
        canvas.focus({ preventScroll: true });
    };
    slider.addEventListener('input', () => {
        showClock();
        scene?.setMoment(momentNow());
        effects?.setMoment(momentNow());
    });
    byId('close-card', HTMLElement).addEventListener('click', close);
    document.addEventListener('keydown', ({ key }) => {
        if (key === 'Escape' && !effects?.close()) close();
    });
    try {
        const [{ startScene }, era] = await Promise.all([import('./old-scene'), page.loadEra()]);
        scene = await startScene({
            ...{ canvas, places, era, moment: momentNow(), film: film() },
            calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            onChoose(id) {
                page.fillCard(card, id);
                scene?.flyTo(id);
            },
            onLook: (ear) => effects?.setEar(ear),
            onOpen: () => loading.classList.add('done'),
            onLost: () => onLost(effects),
        });
    } catch (error) {
        onLost(effects);
        throw new Error(`The park of ${page.year} could not open`, { cause: error });
    }
    // Either may have been changed while the park was being built.
    scene.setMoment(momentNow());
    scene.setFilm(film());
}

export function openPage(page: OldPage): void {
    const parts = createParts();
    const showListOnly = (why: string) => {
        parts.loading.hidden = true;
        parts.card.hidden = true;
        setParkVisible(parts, false);
        parts.note.hidden = false;
        parts.note.textContent = why;
    };
    page.fillList(byId('list', HTMLElement));
    if (!has3d()) return showListOnly(NO_3D);
    void openPark(page, parts, (effects) => {
        effects?.stop();
        showListOnly(STOPPED);
    });
}
