import './dev.css';

import { Mesh } from 'three';

import type { ResortMap } from '../map/types';
import type { Overrides, Stage } from '../scene/overrides';
import type { AppState, Store } from '../store';
import { createClock } from './dev-clock';
import { button, createControls, element, section } from './panel';
import { swapShows } from './example-shows';
import { landsOf, ridesOf } from './places';
import { createRideAlong, JOURNEYS } from './ride-along';
import {
    actionSection,
    cameraSection,
    zoomSection,
    drawingSection,
    layerSection,
    parkSection,
    timeSection,
    type Panel,
} from './sections';
import {
    decodeSettings,
    encodeSettings,
    LAYERS,
    SWITCHES,
    tunedDress,
    tunedPark,
    type DevSettings,
    type Switch,
} from './settings';

const PARAMETER = 'dev';
const TICK_MS = 500;

function overridesFor(panel: Panel, frame: (ms: number) => void, held: () => boolean): Overrides {
    const { settings, clock } = panel;
    return {
        skyTime() {
            const ms = clock.read();
            return ms === undefined ? undefined : { ms, hurried: clock.rate() > 60 };
        },
        park: (now) => tunedPark(now, settings),
        dress: (usual) => tunedDress(usual, settings),
        zooms: (usual) => ({ ...usual, ...settings.zooms }),
        level: () => settings.level,
        pixelRatio: () => settings.ratio,
        pace: () => settings.pace ?? 1,
        mickeyPace: () => settings.mickeyPace ?? 1,
        holdsCamera: held,
        frame,
    };
}

function createApplier({ settings, stage }: Pick<Panel, 'settings' | 'stage'>): () => void {
    const { fog } = stage.scene;
    let wired = false;
    return () => {
        const wire = settings.wire === true;
        stage.refresh();
        stage.scene.fog = settings.noFog ? null : fog;
        stage.scene.traverse((object) => {
            const layer = LAYERS.find((name) => name === object.name);
            if (layer) object.visible = !settings.hidden?.includes(layer);
            // Left alone until asked, because the page draws lines of its own.
            if (wire !== wired && object instanceof Mesh) setWireframe(object, wire);
        });
        wired = wire;
    };
}

function setWireframe({ material }: Mesh, wireframe: boolean): void {
    for (const each of [material].flat()) Object.assign(each, { wireframe });
}

// Averages over half a second, so the figures can be read.
function createReadout(parent: HTMLElement, stage: Stage) {
    const shown = element('output', parent);
    shown.className = 'conductor-dev-readout';
    let [frames, total] = [0, 0];
    return {
        frame(ms: number): void {
            frames += 1;
            total += ms;
        },
        show(): void {
            const { draws, triangles, level } = stage.drawn();
            const ms = frames ? (total / frames).toFixed(1) : '–';
            const count = triangles.toLocaleString('en-US');
            shown.textContent = `${ms} ms a frame, ${draws} draws, ${count} triangles, ${level}`;
            [frames, total] = [0, 0];
        },
    };
}

function linkFor(panel: Panel): string {
    const { settings, clock, store, stage } = panel;
    const state = store.get();
    const off = SWITCHES.filter((name) => !state[name]);
    const full: DevSettings = {
        ...settings,
        hidden: settings.hidden?.length ? settings.hidden : undefined,
        time: clock.read(),
        rate: clock.read() === undefined ? undefined : clock.rate(),
        off: off.length ? off : undefined,
        film: state.film || undefined,
        camera: stage.viewer.orbit(),
    };
    const url = new URL(window.location.href);
    url.searchParams.set(PARAMETER, encodeSettings(full));
    return url.href;
}

// Takes the settings in the address, and returns whether it held the camera.
function restore(panel: Panel): boolean {
    const value = new URLSearchParams(window.location.search).get(PARAMETER);
    if (value === null) return false;
    const found = decodeSettings(value);
    const { time, rate, off, film, camera, ...rest } = found;
    Object.assign(panel.settings, rest);
    if (time !== undefined) panel.clock.set(time, rate ?? 1);
    const switched: Partial<Record<Switch, false>> = Object.fromEntries(
        (off ?? []).map((name) => [name, false as const]),
    );
    panel.store.set({ intro: 'none', ...switched, ...(film ? { film } : {}) });
    if (camera) panel.stage.viewer.flyTo(camera);
    return camera !== undefined;
}

function reset(panel: Panel): void {
    const settings = panel.settings as Record<string, unknown>;
    for (const key of Object.keys(settings)) delete settings[key];
    panel.clock.clear();
    panel.store.set({ towers: true, labels: true, clips: true, mickey: true, film: false });
    const url = new URL(window.location.href);
    url.searchParams.delete(PARAMETER);
    window.history.replaceState(null, '', url);
}

function createShell(signal: AbortSignal) {
    const root = element('div', document.body);
    root.id = 'conductor-dev';
    const opener = button(root, 'Dev', () => open(true));
    opener.className = 'conductor-dev-opener';
    opener.setAttribute('aria-expanded', 'false');
    const panel = element('section', root);
    panel.ariaLabel = 'Developer tools';
    panel.hidden = true;
    const top = element('div', panel);
    top.className = 'conductor-dev-top';
    element('b', top, 'Developer tools');
    const close = button(top, 'Close', () => open(false));
    function open(wanted: boolean): void {
        const inside = root.contains(document.activeElement);
        panel.hidden = !wanted;
        opener.hidden = wanted;
        opener.setAttribute('aria-expanded', String(wanted));
        if (inside) (wanted ? close : opener).focus();
    }
    const key = (event: KeyboardEvent) => {
        const typing = event.target instanceof HTMLInputElement && event.target.type === 'text';
        const modified = event.ctrlKey || event.metaKey || event.altKey;
        if (event.code !== 'Backquote' || modified || typing) return;
        event.preventDefault();
        open(Boolean(panel.hidden));
        if (!panel.hidden) close.focus();
    };
    document.addEventListener('keydown', key, { signal });
    // Kept from the page, which would close its own panels too.
    root.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        open(false);
    });
    return { root, panel, body: element('div', panel), shut: () => open(false) };
}

function shareSection(panel: Panel, body: HTMLElement, clear: () => void): void {
    const row = element('div', body);
    row.className = 'conductor-dev-share';
    const link = document.createElement('input');
    Object.assign(link, { type: 'text', readOnly: true, hidden: true, ariaLabel: 'Link' });
    const copy = button(row, 'Copy link', () => {
        link.value = linkFor(panel);
        link.hidden = false;
        const copied = navigator.clipboard?.writeText(link.value) ?? Promise.reject();
        copied.then(
            () => (copy.textContent = 'Copied'),
            () => link.select(),
        );
        setTimeout(() => (copy.textContent = 'Copy link'), 2000);
    });
    button(row, 'Reset', () => {
        link.hidden = true;
        clear();
    });
    row.append(link);
}

export function startDevTools(
    store: Store<AppState>,
    stage: Stage,
    map: ResortMap,
): { stop(): void } {
    const listeners = new AbortController();
    const shell = createShell(listeners.signal);
    const controls = createControls();
    let held = false;
    const settings: DevSettings = {};
    const applyToScene = createApplier({ settings, stage });
    const showSeason = swapShows(store, settings, () => panel.clock.read());
    const panel: Panel = {
        ...{ controls, settings, clock: createClock(), stage, store },
        apply() {
            applyToScene();
            showSeason();
            controls.sync();
        },
    };
    const readout = createReadout(shell.body, stage);
    shareSection(panel, shell.body, () => {
        held = false;
        reset(panel);
        panel.apply();
        const [home] = landsOf(map);
        if (home) stage.viewer.flyTo(home.view);
    });
    const rideAlong = createRideAlong(store, stage, map);
    const trial = section(shell.body, 'Ride along, or walk (a trial)', true);
    for (const [journey, name] of JOURNEYS) {
        button(trial, name, () => {
            shell.shut();
            rideAlong.start(journey);
        });
    }
    timeSection(panel, shell.body);
    parkSection(panel, shell.body);
    layerSection(panel, shell.body);
    zoomSection(panel, shell.body);
    drawingSection(panel, shell.body);
    actionSection(panel, shell.body);
    cameraSection(panel, shell.body, landsOf(map), ridesOf(map, stage.feet));
    stage.override({
        ...overridesFor(panel, readout.frame, () => held),
        camera: rideAlong.camera,
    });
    held = restore(panel);
    const wanted = decodeURIComponent(window.location.hash.slice(1));
    const asked = JOURNEYS.find(([journey]) => journey === wanted);
    if (asked) rideAlong.start(asked[0]);
    panel.apply();
    const stopUpdates = store.subscribe(() => {
        showSeason();
        controls.sync();
    });
    const timer = setInterval(() => {
        if (shell.panel.hidden) return;
        readout.show();
        controls.tick();
    }, TICK_MS);
    return {
        stop() {
            listeners.abort();
            stopUpdates();
            clearInterval(timer);
            rideAlong.stop();
            shell.root.remove();
        },
    };
}
