import {
    BufferAttribute,
    BufferGeometry,
    Group,
    InstancedMesh,
    Mesh,
    Points,
    Scene,
    type Object3D,
} from 'three';

import { STEP_MS } from '../../shared/contract';
import type { ResortMap } from '../map/types';
import { parkNow, type ParkNow, type RideLook } from '../../shared/park-now';
import { dressAt } from '../../shared/seasons';
import { chooseArea, chooseRide } from '../controls';
import { aboard } from '../ride-alongs';
import type { AppState, Store } from '../store';
import { isFollowing, isWatching } from '../shows';
import { replayRate } from '../timeline';
import { SMALL_SCREEN } from '../view';
import { createAreaNames } from './area-names';
import { areaView, isBeyond, tierAt, ZOOMS, type AreaName, type Tier } from './areas';
import { createBridges } from './bridges';
import { createBreather } from './breather';
import { buildingParts } from './buildings';
import { rideView, viewOf, type Move } from './camera';
import { createBusHours } from './bus-hours';
import { createBuses } from './buses';
import { createCars } from './cars';
import { columnScale, createColumns } from './columns';
import { createCrowd, createCrowdMaterial } from './crowd';
import { GUESTS, openShare } from './crowd-plan';
import { planInBackground } from './crowd-planner';
import { createDecorations } from './decor';
import { createEmbankment } from './embankment';
import { burstsAt, castleNight, createCastleShow, FIREWORKS_OF } from './castle-show';
import { createFantasmic, riverTime } from './fantasmic';
import { createFences } from './fences';
import { createFireworks } from './fireworks';
import { footings } from './footings';
import { createGround } from './ground';
import { createFilm, type FilmFrame } from './film';
import { createClipMarkers, type ClipEvents } from './clip-markers';
import { createLabels } from './labels';
import { createLandmarks } from './landmarks';
import { landLooks } from './land-waits';
import { createLighting } from './lighting';
import { createLoop } from './loop';
import { createUniforms } from './materials';
import { NEAREST_GUEST } from './people';
import { createMeter, type Figures } from './meter';
import { createMickey } from './mickey';
import { createAttention } from './mickey/attention';
import type { Overrides, Stage } from './overrides';
import { listenForTaps, type Point } from './pick';
import { createParades } from './parade';
import { lingerAt, streetIsClosed } from './parade-route';
import { createParkedCars } from './parked-cars';
import { createPlanting } from './planting';
import {
    createSavingGovernor,
    governorFor,
    isEarly,
    LEVELS,
    renderRatio,
    savingLevel,
    type LevelSettings,
} from './quality';
import { createQueues } from './queues';
import { createRandom } from './random';
import { createRain } from './rain';
import { releaseCopies } from './release-copies';
import { createRenderer, type SceneRenderer } from './renderer';
import { createRideAlong } from './ride-along';
import { createRideBoats } from './ride-boats';
import { createRoad } from './road';
import { createRoute } from './route';
import { createStreets } from './streets';
import { createStillness } from './stillness';
import { vehiclesRunAt } from './street-route';
import { createLampDress } from './lamp-dress';
import { keepHours } from './light-hours';
import { createStreetVehicles } from './street-vehicles';
import { createSurroundings } from './surroundings';
import { createTracks } from './tracks';
import { createViewer } from './viewer';
import { createXray } from './xray';
import { lifted as liftedShow, paradeSpot, showView } from './show-view';
import { createWorldOfColor } from './world-of-color';
import {
    createMotion,
    freePace,
    isDazzling,
    isPaused,
    isWholeDay,
    WHOLE_DAY_SPEED,
} from './motion';
import { paceOf } from './night-show';
import { createSkyChange } from './sky-change';

// The rain around a seat, which would dwarf the guests at the size it has over the whole map.
const SEATED_RAIN = 6;

export interface ParkOptions {
    readonly canvas: HTMLCanvasElement;
    readonly labels: HTMLElement;
    readonly places: HTMLElement;
    readonly windows: HTMLElement;
    readonly clips: ClipEvents;
    readonly map: ResortMap;
    readonly store: Store<AppState>;
    readonly calm: boolean;
    // Where Mickey stands, laid out by the page's own styles.
    readonly spot: HTMLElement;
    // Covers the park with darkness, for riding through tunnels.
    readonly tunnel: HTMLElement;
    // Called while everything is still on the page.
    readonly onFailing: () => void;
    readonly onLost: () => void;
    // Called once there is a picture of the park to look at.
    onOpen(): void;
    onFigures(figures: Figures): void;
}

const LONGEST_STEP = 0.05;
const HOUR_MS = 3_600_000;
// How far the wave of colour, which starts from Mickey, has gone once it has crossed him.
const REACHES_MICKEY = 0.15;
const PLAYED_VOLLEY = 9;
// How much further off than the middle of the picture a window onto a video may be.
const CLIP_REACH = 1.4;

// The decorations are a download of their own, which a slow connection may hold up.
const LONGEST_SEASON_WAIT = 1500;
// A lost graphics card never reports that it is ready.
const LONGEST_SHADER_WAIT = 5000;
const waitFor = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Size {
    readonly small: boolean;
    readonly calm: boolean;
}

async function buildPark(
    map: ResortMap,
    { small, calm }: Size,
    warmIn: (object: Object3D, scene: Scene) => void,
) {
    const breathe = createBreather();
    const guests = planInBackground(map, 13, GUESTS);
    const uniforms = createUniforms();
    const random = createRandom(7);
    const scene = new Scene();
    // The shaders depend on the light, so it comes before anything that is warmed up.
    const lighting = createLighting(scene, uniforms);
    const warm = (object: Object3D) => warmIn(object, scene);
    const guestLook = createCrowdMaterial(uniforms);
    // Three.js makes another shader for points that have no place.
    const somewhere = new BufferGeometry().setAttribute(
        'position',
        new BufferAttribute(new Float32Array(3), 3),
    );
    warm(new Points(somewhere, guestLook));
    warm(scene);
    const landmarks = createLandmarks(map, uniforms);
    warm(landmarks.object);
    await breathe();
    const tracks = createTracks(map, uniforms);
    const boats = createRideBoats(uniforms);
    warm(tracks.object);
    warm(boats.object);
    const buildings = new Group();
    for (const build of buildingParts(map, uniforms, random)) {
        await breathe();
        const part = build();
        warm(part);
        buildings.add(part);
    }
    await breathe();
    const feet = footings(map);
    await breathe();
    const columns = createColumns(map, uniforms, calm, feet);
    const queues = createQueues(map, uniforms);
    await breathe();
    const ground = createGround(map, uniforms, random, small);
    warm(ground);
    await breathe();
    const cars = createCars(map, uniforms, createRandom(23));
    const buses = createBuses(map, uniforms);
    warm(cars.object);
    await breathe();
    const parkedCars = createParkedCars(map, uniforms);
    warm(parkedCars.object);
    const planting = createPlanting(map, uniforms, random);
    warm(planting.object);
    await breathe();
    const surroundings = createSurroundings(map, uniforms);
    const fireworks = createFireworks(map, uniforms, createRandom(17));
    const route = createRoute(map, uniforms, feet, calm);
    const crowd = createCrowd(guestLook, await guests());
    scene.add(
        ground,
        createStreets(map, uniforms),
        createBridges(map, uniforms),
        createFences(map, uniforms),
        surroundings.object,
        createEmbankment(uniforms),
        cars.object,
        parkedCars.object,
        buses.object,
        buildings,
        planting.object,
        landmarks.object,
        tracks.object,
        boats.object,
        queues.object,
        crowd.object,
        columns.object,
        fireworks.object,
        route.object,
    );
    releaseCopies(scene);
    crowd.object.name = 'guests';
    cars.object.name = 'cars';
    parkedCars.object.name = 'parked cars';
    buses.object.name = 'buses';
    planting.object.name = 'trees';
    return {
        scene,
        uniforms,
        // What stands all year, which the seasons' decorations are fitted to.
        standing: [buildings, landmarks.solid],
        columns,
        fireworks,
        cars,
        buses,
        lighting,
        route,
        feet,
        setDetail({ shadowSize, plantShare, cars: most }: LevelSettings) {
            lighting.setShadowSize(shadowSize);
            planting.setShare(plantShare);
            surroundings.setShare(plantShare);
            cars.setLimit(most);
        },
        show(
            { rides, crowds, downtown, traffic, parked }: ParkNow,
            lands: readonly RideLook[] = [],
        ) {
            columns.show([...rides, ...lands]);
            queues.show(rides);
            landmarks.show(rides);
            tracks.show(rides);
            boats.show(rides);
            const gates = Math.max(crowds.dl, crowds.dca);
            const island = openShare('island', rides, crowds.dl);
            const redwood = openShare('redwood', rides, crowds.dca);
            crowd.setAmount({ ...crowds, gates, downtown, island, redwood }, rides);
            cars.setTraffic(traffic);
            parkedCars.setShare(parked);
        },
        stage: boats.stage,
        board: tracks.board,
        move(seconds: number, steady: boolean) {
            landmarks.move(seconds, steady);
            tracks.move(seconds);
            boats.move(seconds);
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
    const { ride, park, area, panel, watching, at, snapshot } = state;
    // On small screens the panel is a sheet over the middle of the park.
    const small = window.innerWidth <= SMALL_SCREEN;
    const lifted = panel !== undefined && small;
    const near = ride && !area ? rideView(map, ride, feet.get(ride), lifted) : undefined;
    const show =
        isFollowing(state) && watching && at !== undefined
            ? showView(map, snapshot?.shows ?? [], watching, at)
            : undefined;
    return (
        near ?? (show && small ? liftedShow(show) : show) ?? areaView(area, lifted) ?? viewOf(park)
    );
}

// Nothing else listens for the graphics card going away until the park is standing.
async function buildOn(renderer: SceneRenderer, map: ResortMap, size: Size) {
    try {
        const park = await buildPark(map, size, renderer.warm);
        if (renderer.lost()) throw new Error('The graphics card went away');
        return park;
    } catch (error) {
        renderer.dispose();
        throw new Error('The park could not be built', { cause: error });
    }
}

export async function startPark(options: ParkOptions): Promise<Stage> {
    const { canvas, store, calm, onLost } = options;
    const small = window.innerWidth <= SMALL_SCREEN;
    let overrides: Overrides = {};
    const governor = governorFor(window.location.search, small);
    const thrifty = createSavingGovernor(small);
    let level = governor.level();
    // Visitors can press things while the park is being built, and it catches up at the end.
    const early = store.get();
    const renderer = createRenderer(canvas);
    const size = { small, calm };
    const park = await buildOn(renderer, options.map, size);
    const { scene, uniforms, lighting, columns, fireworks, standing } = park;
    const xray = createXray(scene);
    const decorations = createDecorations(
        { map: options.map, uniforms, sources: standing },
        redraw,
    );
    const rain = createRain(uniforms);
    const changeSky = createSkyChange();
    scene.add(rain.object);
    const lampDress = createLampDress(options.map, uniforms);
    const streetVehicles = createStreetVehicles(uniforms, redraw);
    uniforms.vehicles.value = [...streetVehicles.places];
    const parades = createParades(options.map, uniforms, redraw);
    const water = createWorldOfColor(options.map, uniforms, redraw);
    const fantasmic = createFantasmic(options.map, uniforms, redraw);
    const castleShow = createCastleShow(uniforms, redraw);
    scene.add(streetVehicles.object, parades.object, water.object, castleShow.object);
    scene.add(fantasmic.object);
    scene.add(decorations.object);
    const meter = createMeter();
    const stillness = createStillness(calm);
    const motion = createMotion();
    const road = createRoad();
    const busHours = createBusHours();
    const toPark = () => canvas.focus({ preventScroll: true });
    const markers = createClipMarkers(options.windows, options.clips, toPark);
    const moveCamera = ({ kind }: Move) => {
        if (kind === 'home') store.set({ seated: false });
        stillness.wake();
    };
    const held = () => markers.inUse() || overrides.holdsCamera?.() === true;
    const viewer = createViewer(canvas, calm, moveCamera, held);
    const dim = (dark: number) => {
        const opacity = dark.toFixed(2);
        if (options.tunnel.style.opacity !== opacity) options.tunnel.style.opacity = opacity;
    };
    const rideAlong = createRideAlong(options.map, viewer, canvas, dim, () =>
        store.set({ bare: false, riding: undefined }),
    );
    const mickey = createMickey(options.spot, stillness.wake);
    const film = createFilm(calm);
    const choose = (ride: string) => {
        const { intro, bare } = store.get();
        if (intro === 'none' && !bare) store.set(chooseRide(store.get(), ride));
    };
    const labels = createLabels(options.labels, options.map, choose, toPark);
    const flyToArea = (area: AreaName) => {
        const { intro, bare } = store.get();
        if (intro === 'none' && !bare) store.set(chooseArea(store.get(), area));
    };
    const names = createAreaNames(options.places, flyToArea, toPark);
    // Choosing a ride ends Claude's answer, so while it is open a near miss must not count.
    const asking = () => store.get().panel === 'ask';
    const areaAt = (point: Point) => names.pick(point, viewer.camera, columns.topOf, asking());
    const rideAt = (point: Point) =>
        // From further away only the lands and their towers are there to be touched.
        namesShown(store.get()) === 'rides'
            ? labels.pick(point, viewer.camera, columns.topOf, asking())
            : undefined;
    const stopTaps = listenForTaps(canvas, (point) => {
        // Until the first picture the camera is nowhere, and any ride could seem to be hit.
        if (!frames) return;
        const area = areaAt(point);
        const ride = area ? undefined : rideAt(point);
        if (area) flyToArea(area);
        else if (ride) choose(ride);
    });
    const listeners = new AbortController();
    const { signal } = listeners;
    let before = 0;
    let frames = 0;
    let current = parkNow(undefined, 0);
    let shown = early;
    let onStage = false;
    let pixelsHigh = 0;
    let tier: Tier = 'parks';
    let clipsNear = false;
    // The rides on one of Mickey's routes keep their names from any distance.
    const namesShown = ({ route }: AppState): Tier => (route.length ? 'rides' : tier);
    const attention = createAttention();
    let celebrated = false;

    // Whatever has just appeared needs a shadow, and to be drawn as lines if all else is.
    function redraw(): void {
        const lines = store.get().panel === 'hood';
        if (lines) {
            xray.set(false);
            xray.set(true);
        }
        lighting.setShadows(!lines);
        stillness.wake();
    }

    let dressedFor = -1;
    let holidays = false;
    function dress(now: number): void {
        const hour = Math.floor(now / HOUR_MS);
        if (hour === dressedFor) return;
        dressedFor = hour;
        const usual = dressAt(now);
        const worn = overrides.dress?.(usual) ?? usual;
        decorations.wear(worn);
        lampDress.wear(worn.season);
        streetVehicles.wear(worn.season);
        holidays = worn.season === 'winter';
    }

    // Seats look through a wider lens than the map.
    function sizePoints(): void {
        const { fov } = viewer.camera;
        uniforms.pointSize.value = pixelsHigh / (2 * Math.tan((fov * Math.PI) / 360));
        uniforms.guestCap.value = pixelsHigh * NEAREST_GUEST;
    }

    function resize(): void {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        const settings = LEVELS[level];
        canvas.dataset.quality = level;
        const pixelRatio =
            overrides.pixelRatio?.() ??
            renderRatio({ width, height }, window.devicePixelRatio || 1, settings);
        park.setDetail(settings);
        uniforms.coarse.value = renderer.resize(width, height, pixelRatio, settings) ? 1 : 0;
        pixelsHigh = height * pixelRatio;
        viewer.resize(width / height);
        measure();
    }

    function measure(): void {
        const box = options.spot.getBoundingClientRect();
        onStage = box.width > 0;
        if (onStage) {
            renderer.setStage(box);
            mickey.resize(box.width, box.height);
        }
        labels.measure();
        names.measure();
        stillness.wake();
    }

    // The intro ends in fireworks after dark, whether or not there is a show tonight.
    function celebrate(): void {
        celebrated = true;
        if (uniforms.night.value > 0.5) fireworks.launch(PLAYED_VOLLEY);
    }

    function moveMickey(step: number, { wave, raise }: FilmFrame): void {
        const { average } = current;
        const direction = { ...attention.move(step, shown, raise), average, calm };
        mickey.move(step * (overrides.mickeyPace?.() ?? 1), direction, wave < REACHES_MICKEY);
    }

    function govern(ms: number): void {
        const locked = overrides.level?.();
        const timing = governor.timing();
        const saving = shown.saver && !timing;
        if (locked === undefined || timing) (saving ? thrifty : governor).frame(ms);
        const usual = governor.level();
        const next = locked ?? (saving ? savingLevel(usual, thrifty.level()) : usual);
        if (next === level) return;
        level = next;
        resize();
    }

    function restart(): void {
        governor.restart();
        thrifty.restart();
    }

    function report(ms: number): void {
        const fps = meter.add(ms);
        if (fps !== undefined) options.onFigures({ fps, level, ...renderer.drawn() });
    }

    function draw(at: number): void {
        const elapsed = Math.max(at - before, 0);
        if (isEarly(elapsed, shown.saver) && !governor.timing()) return;
        const step = Math.min(elapsed / 1000, LONGEST_STEP);
        before = at;
        // The card covers the park, so nothing behind it needs drawing once the park is ready.
        if (shown.intro === 'card' && frames > 1 && !governor.timing()) {
            film.move(0, shown);
            return;
        }
        govern(elapsed);
        overrides.frame?.(elapsed);
        const clock = overrides.skyTime?.();
        if (clock) stillness.wake();
        if (shown.panel === 'hood') report(elapsed);
        if (governor.timing() || !stillness.due(at)) return;
        const frame = film.move(step, shown);
        if (frame.intro !== shown.intro) store.set({ intro: frame.intro });
        const mapped = motion.read(shown, elapsed, calm);
        const now = clock?.ms ?? mapped;
        dress(now);
        const riding = aboard(shown) !== undefined;
        const paused = isPaused(shown);
        if (!calm) {
            const pace = overrides.pace?.() ?? 1;
            const moved = motion.move(shown, now, step, pace);
            if (!paused) uniforms.time.value += step * pace;
            if (pace !== 1 || freePace(shown)) park.cars.move(moved - uniforms.moving.value);
            else park.cars.place(road.gone(shown.snapshot, now));
            uniforms.moving.value = moved;
            if (current.lamps > 0.1 || riding) park.move(moved, isDazzling(shown));
        }
        // Clock and wheels part ways through a whole day, and where nothing may move
        const ahead = calm || isWholeDay(shown) ? 0 : 1000;
        park.buses.move(uniforms.moving.value, (turnsIn) =>
            busHours.areOn(shown.snapshot, shown.now, now + turnsIn * ahead, shown.at ?? shown.now),
        );
        // Where nothing may move, the vehicles stand in the street instead of driving up
        const shows = shown.snapshot?.shows ?? [];
        const driving = vehiclesRunAt(now) && !streetIsClosed(shows, now);
        streetVehicles.move(uniforms.moving.value, calm ? 1 : step, driving);
        const wholeDay = isWholeDay(shown);
        const slowed = WHOLE_DAY_SPEED / replayRate(shown);
        parades.move(shows, wholeDay ? lingerAt(shows, now, slowed) : now, uniforms.time.value);
        const watched = isWatching(shown);
        const hurried = isDazzling(shown) || clock?.hurried === true;
        const quick = watched || shown.playing !== undefined;
        water.move(
            shows,
            now,
            holidays,
            paceOf(calm, hurried),
            watched ? shown.watching : undefined,
            quick,
        );
        // Ships that kept to a show would race round the river in a moment
        park.stage(wholeDay ? undefined : riverTime(shows, now));
        fantasmic.move(
            shows,
            now,
            holidays,
            paceOf(calm, hurried),
            watched ? shown.watching : undefined,
            quick,
        );
        const castle = castleNight(shows, now);
        castleShow.move(castle, paceOf(calm, hurried), watched ? shown.watching : undefined);
        if (!calm) {
            const bursting = burstsAt(shown.snapshot, now);
            fireworks.move(paused ? 0 : step, bursting, castle && FIREWORKS_OF[castle.style]);
        }
        const name = isFollowing(shown) ? shown.watching?.name : undefined;
        viewer.follow(name === undefined ? undefined : paradeSpot(shows, name, now));
        viewer.move(step);
        rideAlong.move(step, uniforms.moving.value);
        sizePoints();
        columns.move(step, frame.grow, columnScale(viewer.orbit().distance * viewer.pullBack()));
        if (frame.intro === 'opening' && frame.wave > 0.3 && !celebrated) celebrate();
        uniforms.lamps.value = current.lamps;
        keepHours(uniforms, now);
        const sky = changeSky(current, step, calm);
        uniforms.rain.value = sky.rain;
        uniforms.wet.value = sky.wet;
        const reach = riding ? SEATED_RAIN : viewer.orbit().distance;
        rain.move(step, { camera: viewer.camera, reach }, calm ? 0 : sky.rain);
        const { exposure, night } = lighting.update(now, sky, viewer.pullBack(), hurried || quick);
        if (onStage) moveMickey(step, frame);
        const xrayed = shown.panel === 'hood';
        renderer.render({
            scene,
            camera: viewer.camera,
            exposure: xrayed ? 1 : exposure,
            night: xrayed ? 1 : night,
            time: uniforms.time.value,
            film: frame,
            staged: onStage,
        });
        if (frames === 1) options.onOpen();
        if (frames++ % 2 === 0) placeNames();
    }

    // The names and the windows change with how far away the camera is.
    function placeNames(): void {
        const { distance } = viewer.orbit();
        const zooms = overrides.zooms?.(ZOOMS) ?? ZOOMS;
        const next = tierAt(distance, tier, zooms);
        const near = !isBeyond(distance, zooms.clips, !clipsNear);
        if (next !== tier || near !== clipsNear) {
            tier = next;
            clipsNear = near;
            showParts(shown);
        }
        const taken = labels.place(viewer.camera, columns.topOf);
        const reach = clipsNear ? distance * viewer.pullBack() * CLIP_REACH : 0;
        markers.place(viewer.camera, names.place(viewer.camera, taken, columns.topOf), reach);
    }

    function update(state: AppState): void {
        const before = shown;
        shown = state;
        if (
            state.park !== before.park ||
            state.ride !== before.ride ||
            state.area !== before.area ||
            state.flights !== before.flights
        ) {
            viewer.flyTo(goalFor(options.map, park.feet, state));
        }
        if (aboard(state) !== aboard(before)) {
            park.board(aboard(state));
            rideAlong.board(aboard(state));
        }
        showParts(state);
        attention.notice(before, state);
        if (state.route !== before.route) park.route.show(state.route);
        if (state.panel !== before.panel) {
            const lines = state.panel === 'hood';
            xray.set(lines);
            lighting.setShadows(!lines);
            governor.pause(lines);
            thrifty.pause(lines);
            meter.reset();
        }
        if (state.saver !== before.saver) restart();
        if (state.flat !== before.flat) layFlat(state.flat);
        const resized =
            state.panel !== before.panel ||
            state.ride !== before.ride ||
            state.area !== before.area;
        const cleared = state.menu !== before.menu || state.details !== before.details;
        const talked = state.telling !== before.telling;
        const hid = state.mickey !== before.mickey || state.bare !== before.bare;
        const swapped = talked || hid || state.intro !== before.intro;
        if (resized || cleared || swapped) measure();
        if (state.intro === 'opening' && before.intro === 'card') {
            viewer.swoop();
            celebrated = false;
        }
        if (state.at !== before.at) {
            const passed = burstsAt(state.snapshot, state.at ?? state.now);
            // A whole day crosses a show in a moment, so its bursts are queued.
            if (isWholeDay(state) && passed) fireworks.launch(PLAYED_VOLLEY);
        }
        const step = ({ at }: AppState) => at && Math.floor(at / STEP_MS);
        const fresh = state.snapshot !== before.snapshot || state.now !== before.now;
        if (fresh || step(state) !== step(before)) showWaits(state);
        if (fresh) measure();
        stillness.wake();
    }

    function layFlat(flat: boolean): void {
        viewer.setFlat(flat);
        labels.setFlat(flat);
    }

    function showParts(state: AppState): void {
        // The towers and names would stand in the way of a show.
        const clear = state.bare || isFollowing(state);
        const level = namesShown(state) === 'rides' ? 'rides' : 'lands';
        // The flat map posts every wait, and its towers would only be seen from above.
        columns.setShown(state.towers && !clear && !state.flat ? level : undefined);
        const named = state.labels && !clear;
        labels.setShown(named && namesShown(state) === 'rides');
        names.setTier(named ? namesShown(state) : undefined);
        markers.setShown(state.clips && !clear);
    }

    function showWaits({ snapshot, now, at }: AppState): void {
        const real = parkNow(snapshot, now, at);
        current = overrides.park?.(real) ?? real;
        const lands = landLooks(current.rides);
        park.show(current, lands);
        labels.show(current.rides);
        names.show(lands);
    }

    function stop(): void {
        loop.stop();
        listeners.abort();
        viewer.stop();
        rideAlong.stop();
        stopTaps();
        stopUpdates();
        panels.disconnect();
        labels.stop();
        names.stop();
        markers.stop();
        decorations.stop();
        streetVehicles.stop();
        castleShow.stop();
        rain.stop();
        fireworks.stop();
        parades.stop();
        water.stop();
        fantasmic.stop();
        lampDress.dispose();
        // The park's own materials have to be back before they can be freed.
        xray.set(false);
        dispose(
            scene,
            [
                uniforms.groundMap,
                uniforms.lampMap,
                uniforms.homeMap,
                uniforms.shadeMap,
                uniforms.lateMap,
            ].map((u) => u.value),
        );
        mickey.dispose();
        renderer.dispose();
    }

    function refresh(): void {
        restart();
        resize();
        dressedFor = -1;
        showWaits(shown);
    }

    function fail(): void {
        options.onFailing();
        stop();
        onLost();
    }

    const loop = createLoop(draw, fail);
    const run = () => {
        meter.reset();
        restart();
        loop.run(!document.hidden);
    };
    const reshape = () => {
        restart();
        resize();
    };
    const stopUpdates = store.subscribe(update);
    // These show themselves after the park has heard, and the names must keep clear of them.
    const panels = new ResizeObserver(measure);
    document
        .querySelectorAll('#ask, #calendar, #records, #changes, #ride, #bubble, #timeline')
        .forEach((panel) => panels.observe(panel));
    canvas.addEventListener('webglcontextlost', fail, { signal });
    window.addEventListener('resize', reshape, { signal });
    canvas.addEventListener(
        'pointermove',
        ({ pointerType, buttons, clientX: x, clientY: y }) => {
            if (pointerType !== 'mouse' || buttons) return;
            canvas.style.cursor =
                !shown.bare && (areaAt({ x, y }) ?? rideAt({ x, y })) ? 'pointer' : '';
        },
        { signal },
    );
    document.addEventListener('visibilitychange', run, { signal });
    resize();
    // Text changes size when its font arrives, which moves the areas labels must avoid.
    void document.fonts.ready.then(() => signal.aborted || measure());
    showWaits(shown);
    showParts(shown);
    layFlat(shown.flat);
    viewer.flyTo(viewOf(shown.park));
    // Whoever opened the park before it had loaded still gets the flight.
    if (shown.intro === 'opening') viewer.swoop();
    update(store.get());
    // Before the first picture, so that the season is in place by the time the park is seen.
    dress(shown.at ?? Date.now());
    const late = waitFor(LONGEST_SHADER_WAIT);
    const seasonIn = Promise.race([decorations.settled(), waitFor(LONGEST_SEASON_WAIT)]);
    const ready = async () => {
        await Promise.all([renderer.prepare(scene, viewer.camera, late), seasonIn]);
        if (signal.aborted) return;
        renderer.warm(decorations.object, scene);
        await renderer.prepare(scene, viewer.camera, late);
    };
    void ready().then(
        () => signal.aborted || run(),
        (error: unknown) => {
            if (!signal.aborted) fail();
            throw new Error('The 3D park could not get ready', { cause: error });
        },
    );
    return {
        scene,
        uniforms,
        viewer,
        fireworks,
        feet: park.feet,
        override: (next) => (overrides = next),
        refresh,
        drawn: () => ({ ...renderer.drawn(), level }),
        stop,
    };
}
