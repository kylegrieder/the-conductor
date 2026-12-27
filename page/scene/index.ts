import { InstancedMesh, Mesh, Points, Scene } from 'three';

import { STEP_MS } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { parkNow, type ParkNow } from '../../shared/park-now';
import { chooseRide } from '../controls';
import type { AppState, Store } from '../store';
import { fireworksAt } from '../timeline';
import { SMALL_SCREEN } from '../view';
import { createBridges } from './bridges';
import { createBuildings } from './buildings';
import { rideView, viewOf } from './camera';
import { createCars } from './cars';
import { createColumns } from './columns';
import { createCrowd, islandShare } from './crowd';
import { createEmbankment } from './embankment';
import { createFireworks } from './fireworks';
import { footings } from './footings';
import { createGround, loadPaint } from './ground';
import { createFilm, type FilmFrame } from './film';
import { createLabels } from './labels';
import { createLandmarks } from './landmarks';
import { createLighting } from './lighting';
import { createLoop } from './loop';
import { createUniforms } from './materials';
import { createMeter, type Figures } from './meter';
import { createMickey } from './mickey';
import { listenForTaps, type Point } from './pick';
import { createPlanting } from './planting';
import {
    createResolution,
    governorFor,
    initialQuality,
    remember,
    renderRatio,
    LEVELS,
    type LevelSettings,
} from './quality';
import { createQueues } from './queues';
import { createRandom } from './random';
import { createRenderer } from './renderer';
import { createRoute } from './route';
import { createStreets } from './streets';
import { createStillness } from './stillness';
import { createTracks } from './tracks';
import { createViewer } from './viewer';
import { createXray } from './xray';

export interface ParkOptions {
    readonly canvas: HTMLCanvasElement;
    readonly labels: HTMLElement;
    readonly map: ResortMap;
    readonly store: Store<AppState>;
    readonly calm: boolean;
    // Where Mickey stands, laid out by the page's own styles.
    readonly spot: HTMLElement;
    readonly cardShownFor: number;
    readonly onLost: () => void;
    onFigures(figures: Figures): void;
}

const LONGEST_STEP = 0.15;
const WATCHES_FLIGHT = 1.6;
const PLAYED_VOLLEY = 9;

// Give the browser a chance to paint controls and handle input between construction stages.
const yieldTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function buildPark(
    map: ResortMap,
    small: boolean,
    calm: boolean,
    people: number,
    scale: number,
) {
    const uniforms = createUniforms();
    const random = createRandom(7);
    const scene = new Scene();
    const paint = loadPaint();
    await yieldTask();
    const landmarks = createLandmarks(map, uniforms);
    const tracks = createTracks(map, uniforms);
    await yieldTask();
    const buildings = createBuildings(map, uniforms, random);
    const feet = footings(map, [buildings, landmarks.solid]);
    const columns = createColumns(map, uniforms, calm, feet);
    const queues = createQueues(map, uniforms, createRandom(11));
    await yieldTask();
    const crowd = createCrowd(map, uniforms, createRandom(13), people);
    await yieldTask();
    const ground = createGround(
        map,
        uniforms,
        random,
        small,
        scale,
        await Promise.race([
            paint,
            new Promise<[]>((resolve) => setTimeout(() => resolve([]), 150)),
        ]),
    );
    const cars = createCars(map, uniforms, createRandom(23));
    await yieldTask();
    const planting = createPlanting(map, uniforms, random);
    await yieldTask();
    const fireworks = createFireworks(map, uniforms, createRandom(17));
    const route = createRoute(map, uniforms, feet, calm);
    const lighting = createLighting(scene, uniforms);
    scene.add(
        ground,
        createStreets(map, uniforms),
        createBridges(map, uniforms),
        createEmbankment(uniforms),
        cars.object,
        buildings,
        planting.object,
        landmarks.object,
        tracks.object,
        queues.object,
        crowd.object,
        columns.object,
        fireworks.object,
        route.object,
    );
    return {
        scene,
        uniforms,
        columns,
        fireworks,
        cars,
        lighting,
        route,
        feet,
        setDetail({ shadowSize, plantShare, people, cars: most }: LevelSettings) {
            lighting.setShadowSize(shadowSize);
            planting.setShare(plantShare);
            crowd.setLimit(people);
            cars.setLimit(most);
        },
        show({ rides, crowds, downtown, traffic }: ParkNow) {
            columns.show(rides);
            queues.show(rides);
            const gates = Math.max(crowds.dl, crowds.dca);
            crowd.setAmount({ ...crowds, gates, downtown, island: islandShare(rides, crowds.dl) });
            cars.setTraffic(traffic);
        },
        move(seconds: number) {
            landmarks.move(seconds);
            tracks.move(seconds);
        },
    };
}

function dispose(scene: Scene, textures: readonly { dispose(): void }[]): void {
    scene.traverse((object) => {
        if (!(object instanceof Mesh || object instanceof Points)) return;
        object.geometry.dispose();
        if (object instanceof InstancedMesh) object.dispose();
        [object.material].flat().forEach((material) => material.dispose());
    });
    textures.forEach((texture) => texture.dispose());
}

function goalFor(map: ResortMap, feet: ReadonlyMap<string, number>, state: AppState) {
    const { ride, park, panel } = state;
    // On small screens the panel is a sheet over the middle of the park.
    const lifted = panel !== undefined && window.innerWidth <= SMALL_SCREEN;
    const near = ride ? rideView(map, ride, feet.get(ride), lifted) : undefined;
    return near ?? viewOf(park);
}

export async function startPark(options: ParkOptions): Promise<{ stop(): void }> {
    const { canvas, store, calm, onLost } = options;
    const small = window.innerWidth <= SMALL_SCREEN;
    const start = initialQuality(
        small,
        navigator.hardwareConcurrency,
        (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    );
    const governor = governorFor(window.location.search, small, start);
    const battery = document.querySelector<HTMLButtonElement>('#battery');
    let saving = false;
    try {
        saving =
            localStorage.getItem('park-battery') === 'true' &&
            !new URLSearchParams(location.search).has('quality');
    } catch {
        /* Storage is optional. */
    }
    if (battery) {
        battery.disabled = true;
        battery.ariaPressed = String(saving);
    }
    let level = saving ? ('lowest' as const) : governor.level();

    const initial = store.get();
    const resolution = createResolution();
    const automatic = governor.timing();
    const renderer = createRenderer(canvas);
    let park: Awaited<ReturnType<typeof buildPark>>;
    try {
        park = await buildPark(
            options.map,
            small,
            calm,
            LEVELS[governor.level()].people,
            Math.min(LEVELS[level].groundScale, Math.floor(renderer.maxTextureSize / 150)),
        );

        if (renderer.lost()) {
            throw new Error('Graphics context lost during construction');
        }
    } catch (error) {
        renderer.dispose();
        throw error;
    }
    const { scene, uniforms, lighting, columns, fireworks } = park;
    if (battery) battery.disabled = false;
    const xray = createXray(scene);
    const meter = createMeter();
    const stillness = createStillness(calm);
    let activeUntil = 0;
    function wake() {
        activeUntil = performance.now() + 2500;
        stillness.wake();
    }
    const viewer = createViewer(canvas, calm, wake);
    const mickey = createMickey();
    const film = createFilm(calm, options.cardShownFor);
    const choose = (ride: string) => {
        if (store.get().intro === 'none') store.set(chooseRide(store.get(), ride));
    };
    const labels = createLabels(options.labels, options.map, choose, () =>
        canvas.focus({ preventScroll: true }),
    );
    // Choosing a ride ends Claude's answer, so while it is open a near miss must not count.
    const rideAt = (point: Point) =>
        labels.pick(point, viewer.camera, columns.topOf, store.get().panel === 'ask');
    const stopTaps = listenForTaps(canvas, (point) => {
        const ride = rideAt(point);
        if (ride) choose(ride);
    });
    const listeners = new AbortController();
    const { signal } = listeners;
    let before = 0;
    let lastDraw = 0;
    battery?.addEventListener(
        'click',
        () => {
            saving = !saving;
            battery.ariaPressed = String(saving);
            try {
                localStorage.setItem('park-battery', String(saving));
            } catch {
                /* Use this session only. */
            }
            level = saving ? 'lowest' : governor.level();
            governor.restart();
            resize();
            wake();
        },
        { signal },
    );
    let frames = 0;
    let current = parkNow(undefined, 0);
    let shown = initial;
    let onStage = false;
    let watching = 0;
    let celebrated = false;

    function resize(): void {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        const settings = LEVELS[level];
        canvas.dataset.quality = level;
        const pixelRatio =
            renderRatio(width, height, window.devicePixelRatio || 1, settings) *
            (level === 'lowest' && !saving ? resolution.scale() : 1);
        park.setDetail(settings);
        uniforms.coarse.value = renderer.resize(width, height, pixelRatio, settings) ? 1 : 0;
        uniforms.pointSize.value = height * pixelRatio * 1.45;
        viewer.resize(width / height);
        measure();
    }

    function measure(): void {
        const box = options.spot.getBoundingClientRect();
        onStage = box.width > 0;
        if (onStage) {
            renderer.setStage(box);
            mickey.resize(box.width / box.height);
        }
        labels.measure();
        stillness.wake();
    }

    // The intro ends in fireworks after dark, whether or not there is a show tonight.
    function celebrate(): void {
        celebrated = true;
        if (uniforms.night.value > 0.5) fireworks.launch(PLAYED_VOLLEY);
    }

    // With reduced motion too few frames are drawn to count the time down again.
    function watch(): void {
        if (!calm) watching = WATCHES_FLIGHT;
    }

    function moveMickey(step: number, { wave, raise }: FilmFrame): void {
        watching = Math.max(watching - step, 0);
        const colouring = shown.intro !== 'none' && wave > 0 && wave < 2.2;
        const direction = {
            average: current.average,
            watching: watching > 0 || colouring || shown.playing !== undefined,
            raise,
            calm,
        };
        mickey.move(step, direction, uniforms, viewer.camera.matrixWorldInverse);
    }

    function govern(ms: number): void {
        const next = governor.frame(ms);
        if (saving || next === level) return;
        level = next;
        remember(level);
        resize();
    }

    function report(ms: number): void {
        const fps = meter.add(ms);
        if (fps !== undefined) options.onFigures({ fps, level, ...renderer.drawn() });
    }

    function draw(at: number): void {
        const elapsed = Math.max(at - before, 0);

        before = at;
        if (!saving || governor.timing()) govern(elapsed);
        if (shown.panel === 'hood') report(elapsed);
        const active = at < activeUntil || shown.intro !== 'none' || shown.playing !== undefined;
        const idleRate = shown.panel ? 10 : level === 'low' || level === 'lowest' ? 15 : 30;
        const fps =
            shown.panel === 'hood' ? Infinity : active ? (saving ? 30 : Infinity) : idleRate;
        const sample =
            automatic &&
            !calm &&
            !saving &&
            active &&
            level === 'lowest' &&
            shown.panel !== 'hood' &&
            !governor.timing();
        if (resolution.frame(sample ? elapsed : 0)) resize();
        if (governor.timing() || !stillness.due(at, fps)) return;
        const step = Math.min(Math.max(at - lastDraw, 0) / 1000, LONGEST_STEP);
        lastDraw = at;
        const frame = film.move(step, shown);
        if (frame.intro !== shown.intro) store.set({ intro: frame.intro });
        if (!calm) {
            uniforms.time.value += step;
            park.cars.move(step);
            if (current.lamps > 0.1) park.move(uniforms.time.value);
        }
        if (!calm) fireworks.move(step, fireworksAt(shown.snapshot, shown.at ?? Date.now()));
        viewer.move(step);
        columns.move(step, frame.grow);
        if (frame.intro === 'opening' && frame.wave > 0.3 && !celebrated) celebrate();
        uniforms.lamps.value = current.lamps;
        const { exposure, night } = lighting.update(
            shown.at ?? Date.now(),
            current.cloud,
            viewer.pullBack(),
            shown.playing !== undefined,
        );
        if (onStage) moveMickey(step, frame);
        const xrayed = shown.panel === 'hood';
        renderer.render({
            scene,
            camera: viewer.camera,
            exposure: xrayed ? 1 : exposure,
            night: xrayed ? 1 : night,
            time: uniforms.time.value,
            film: frame,
            stage: onStage ? mickey : undefined,
        });
        if (frames++ % 2 === 0) labels.place(viewer.camera, columns.topOf);
    }

    function update(state: AppState): void {
        const before = shown;
        shown = state;
        if (
            state.park !== before.park ||
            state.ride !== before.ride ||
            state.flights !== before.flights
        ) {
            wake();
            viewer.flyTo(goalFor(options.map, park.feet, state));
            watch();
        }
        if (state.route !== before.route) park.route.show(state.route);
        if (state.panel !== before.panel) {
            const lines = state.panel === 'hood';
            xray.set(lines);
            lighting.setShadows(!lines);
            governor.pause(lines);
            meter.reset();
        }
        const resized = state.panel !== before.panel || state.ride !== before.ride;
        const cleared = state.menu !== before.menu || state.greeted !== before.greeted;
        if (resized || cleared || state.intro !== before.intro) measure();
        if (state.intro === 'opening' && before.intro === 'card') {
            viewer.swoop();
            celebrated = false;
        }
        if (state.at !== before.at) {
            watch();
            const passed = fireworksAt(state.snapshot, state.at ?? state.now);
            // Playback crosses a whole show in a moment, so its bursts are queued.
            if (state.playing && passed) fireworks.launch(PLAYED_VOLLEY);
        }
        const step = ({ at }: AppState) => at && Math.floor(at / STEP_MS);
        const fresh = state.snapshot !== before.snapshot || state.now !== before.now;
        if (fresh || step(state) !== step(before)) showWaits(state);
        if (fresh) measure();
        stillness.wake();
    }

    function showWaits({ snapshot, now, at }: AppState): void {
        current = parkNow(snapshot, now, at);
        park.show(current);
        labels.show(current.rides);
    }

    function stop(): void {
        loop.stop();
        listeners.abort();
        viewer.stop();
        stopTaps();
        stopUpdates();
        labels.stop();
        // The park's own materials have to be back before they can be freed.
        xray.set(false);
        dispose(
            scene,
            [uniforms.groundMap, uniforms.lampMap, uniforms.shadeMap].map((u) => u.value),
        );
        mickey.dispose();
        renderer.dispose();
    }

    function fail(): void {
        stop();
        onLost();
    }

    const loop = createLoop(draw, fail);
    const run = () => {
        wake();
        lastDraw = performance.now();
        meter.reset();
        governor.restart();
        loop.run(!document.hidden);
    };
    const reshape = () => {
        governor.restart();
        resize();
    };
    const stopUpdates = store.subscribe(update);
    canvas.addEventListener('webglcontextlost', fail, { signal });
    window.addEventListener('resize', reshape, { signal });
    canvas.addEventListener(
        'pointermove',
        ({ pointerType, buttons, clientX: x, clientY: y }) => {
            if (pointerType !== 'mouse' || buttons) return;
            canvas.style.cursor = rideAt({ x, y }) ? 'pointer' : '';
        },
        { signal },
    );
    document.addEventListener('visibilitychange', run, { signal });
    resize();
    // Text changes size when its font arrives, which moves the areas labels must avoid.
    void document.fonts.ready.then(() => signal.aborted || measure());
    showWaits(shown);
    viewer.flyTo(viewOf(shown.park));
    if (store.get() !== shown) update(store.get());
    run();
    return { stop };
}
