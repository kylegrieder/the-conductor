import type { Ear } from '../listening';
import { IN_COLOUR, nextWave } from '../scene/film';
import { createLoop } from '../scene/loop';
import { NEAREST_GUEST } from '../scene/people';
import { listenForTaps } from '../scene/pick';
import { governorFor, LEVELS, renderRatio } from '../scene/quality';
import { createRenderer, type SceneRenderer } from '../scene/renderer';
import { createStillness } from '../scene/stillness';
import { createViewer } from '../scene/viewer';
import { SMALL_SCREEN } from '../view';
import type { Era, OldLand, Tier } from './era';
import { createNames } from './names';

export interface SceneOptions {
    readonly canvas: HTMLCanvasElement;
    readonly places: HTMLElement;
    readonly era: Era;
    readonly calm: boolean;
    readonly moment: number;
    readonly film: boolean;
    onChoose(id: string): void;
    // Told again and again what the camera looks at, and from where.
    onLook(ear: Ear): void;
    // Called once there is a picture of the park to look at.
    onOpen(): void;
    onLost(): void;
}

export interface OldScene {
    setMoment(ms: number): void;
    setFilm(film: boolean): void;
    flyTo(id: string): void;
}

const LONGEST_STEP = 0.05;
// A lost graphics card never reports that it is ready.
const LONGEST_SHADER_WAIT = 5000;
const CLEAR = { cloud: 0.08, rain: 0 } as const;
const FILM = { grow: 1, intro: 'none', raise: 0, iris: IN_COLOUR } as const;
const waitFor = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const isSmall = () => window.innerWidth <= SMALL_SCREEN;

// The visitor's view of the park: the camera, the moment, and the names over it.
function createView(options: SceneOptions, land: OldLand) {
    const { canvas, places, era, calm, onChoose, moment } = options;
    const { uniforms, lighting } = land;
    const stillness = createStillness(calm);
    const viewer = createViewer(
        canvas,
        calm,
        ({ kind }) => {
            if (kind === 'home') viewer.flyTo(era.home);
            stillness.wake();
        },
        () => false,
    );
    const toPark = () => canvas.focus({ preventScroll: true });
    const names = createNames(places, era.places, onChoose, toPark);
    let tier: Tier = 'lands';
    let hurried = false;
    let shown = moment;
    let { film } = options;
    // Starts where the last wave would have ended, so that no colour shows before the film.
    let wave = nextWave(0, film, 0, true);
    return {
        viewer,
        names,
        due: stillness.due,
        measure() {
            names.measure();
            stillness.wake();
        },
        setMoment(ms: number) {
            shown = ms;
            hurried = true;
            land.setMoment(ms);
            stillness.wake();
        },
        setFilm(wanted: boolean) {
            film = wanted;
            stillness.wake();
        },
        flyTo(id: string) {
            viewer.flyTo(era.viewOf(id, isSmall()));
            stillness.wake();
        },
        move(step: number) {
            if (!calm) {
                uniforms.time.value += step;
                uniforms.moving.value = uniforms.time.value;
                land.move(uniforms.time.value);
            }
            viewer.move(step);
            const light = lighting.update(shown, CLEAR, viewer.pullBack(), hurried);
            hurried = false;
            wave = nextWave(wave, film, step, calm);
            return { ...light, film: { ...FILM, wave } };
        },
        placeNames() {
            const ear = viewer.orbit();
            const { distance } = ear;
            options.onLook(ear);
            tier = era.tierAt(distance, tier);
            names.place(viewer.camera, tier);
        },
    };
}
type View = ReturnType<typeof createView>;

function createPicture(
    { canvas, onOpen }: SceneOptions,
    { land, view, renderer }: { land: OldLand; view: View; renderer: SceneRenderer },
) {
    const governor = governorFor(window.location.search, isSmall());
    const { scene, uniforms } = land;
    const { camera, resize: reshape } = view.viewer;
    let level = governor.level();
    let [before, frames] = [0, 0];

    function resize(): void {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        const settings = LEVELS[level];
        canvas.dataset.quality = level;
        const ratio = renderRatio({ width, height }, window.devicePixelRatio || 1, settings);
        land.setDetail(settings);
        uniforms.fine.value = settings.fine ? 1 : 0;
        uniforms.coarse.value = renderer.resize(width, height, ratio, settings) ? 1 : 0;
        reshape(width / height);
        uniforms.pointSize.value = (height * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
        uniforms.guestCap.value = height * ratio * NEAREST_GUEST;
        view.measure();
    }

    function draw(at: number): void {
        const elapsed = Math.max(at - before, 0);
        before = at;
        governor.frame(elapsed);
        if (governor.level() !== level) {
            level = governor.level();
            resize();
        }
        if (governor.timing() || !view.due(at)) return;
        const look = view.move(Math.min(elapsed / 1000, LONGEST_STEP));
        const time = uniforms.time.value;
        renderer.render({ scene, camera, ...look, time, staged: false });
        if (frames === 1) onOpen();
        if (frames++ % 2 === 0) view.placeNames();
    }
    return { draw, resize, restart: governor.restart };
}

function listenForPointer(
    { canvas, onChoose }: SceneOptions,
    { names }: View,
    signal: AbortSignal,
): void {
    const stopTaps = listenForTaps(canvas, (point) => {
        const id = names.pick(point);
        if (id) onChoose(id);
    });
    signal.addEventListener('abort', stopTaps);
    canvas.addEventListener(
        'pointermove',
        ({ pointerType, buttons, clientX: x, clientY: y }) => {
            if (pointerType !== 'mouse' || buttons) return;
            canvas.style.cursor = names.pick({ x, y }) ? 'pointer' : '';
        },
        { signal },
    );
}

async function buildOn(renderer: SceneRenderer, era: Era): Promise<OldLand> {
    try {
        const land = await era.buildLand(isSmall(), renderer.warm);
        if (renderer.lost()) throw new Error('The graphics card went away');
        return land;
    } catch (error) {
        renderer.dispose();
        throw new Error(`The park of ${era.year} could not be built`, { cause: error });
    }
}

export async function startScene(options: SceneOptions): Promise<OldScene> {
    const { canvas, era } = options;
    const renderer = createRenderer(canvas);
    const land = await buildOn(renderer, era);
    const view = createView(options, land);
    const { viewer } = view;
    const picture = createPicture(options, { land, view, renderer });
    const listeners = new AbortController();
    const { signal } = listeners;
    const panels = new ResizeObserver(view.measure);
    function stop(): void {
        loop.stop();
        listeners.abort();
        panels.disconnect();
        viewer.stop();
        renderer.dispose();
        options.places.replaceChildren();
        options.onLost();
    }
    const loop = createLoop(picture.draw, stop);
    const run = () => {
        picture.restart();
        loop.run(!document.hidden);
    };
    const reshape = () => {
        picture.restart();
        picture.resize();
    };
    document
        .querySelectorAll('#ride, #timeline, #filters, #in-colour')
        .forEach((panel) => panels.observe(panel));
    canvas.addEventListener('webglcontextlost', stop, { signal });
    window.addEventListener('resize', reshape, { signal });
    document.addEventListener('visibilitychange', run, { signal });
    listenForPointer(options, view, signal);
    picture.resize();
    void document.fonts.ready.then(() => signal.aborted || view.measure());
    viewer.flyTo(era.home);
    // Long enough to arrive, rather than sweep in from today's view, but not to start swaying.
    viewer.move(3.5);
    try {
        await renderer.prepare(land.scene, viewer.camera, waitFor(LONGEST_SHADER_WAIT));
    } catch (error) {
        stop();
        throw new Error(`The park of ${era.year} could not be drawn`, { cause: error });
    }
    if (!signal.aborted) run();
    return { setMoment: view.setMoment, setFilm: view.setFilm, flyTo: view.flyTo };
}
