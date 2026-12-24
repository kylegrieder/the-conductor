import { InstancedMesh, Mesh, Points, Scene } from 'three';

import type { ResortMap } from '../map/types';
import { parkNow, type ParkNow } from '../park-now';
import type { AppState, Store } from '../store';
import { createBuildings } from './buildings';
import { createColumns } from './columns';
import { createCrowd } from './crowd';
import { footings } from './footings';
import { createGround } from './ground';
import { createLabels } from './labels';
import { createLandmarks } from './landmarks';
import { createLighting } from './lighting';
import { createLoop } from './loop';
import { createUniforms } from './materials';
import { createPlanting } from './planting';
import { governorFor, LEVELS, type LevelSettings } from './quality';
import { createQueues } from './queues';
import { createRandom } from './random';
import { createRenderer } from './renderer';
import { createTracks } from './tracks';
import { createViewer, SMALL_SCREEN } from './viewer';

export interface ParkOptions {
    readonly canvas: HTMLCanvasElement;
    readonly labels: HTMLElement;
    readonly map: ResortMap;
    readonly store: Store<AppState>;
    readonly calm: boolean;
    readonly onLost: () => void;
}

const LONGEST_STEP = 0.05;

function buildPark(map: ResortMap, small: boolean, calm: boolean, people: number) {
    const uniforms = createUniforms();
    const random = createRandom(7);
    const scene = new Scene();
    const landmarks = createLandmarks(map, uniforms);
    const tracks = createTracks(map, uniforms);
    const buildings = createBuildings(map, uniforms, random);
    const feet = footings(map, [buildings, landmarks.solid]);
    const columns = createColumns(map, uniforms, calm, feet);
    const queues = createQueues(map, uniforms, createRandom(11));
    const crowd = createCrowd(map, uniforms, createRandom(13), people);
    const ground = createGround(map, uniforms, random, small);
    const planting = createPlanting(map, uniforms, random);
    const lighting = createLighting(scene, uniforms);
    scene.add(
        ground,
        buildings,
        planting.object,
        landmarks.object,
        tracks.object,
        queues.object,
        crowd.object,
        columns.object,
    );
    return {
        scene,
        uniforms,
        columns,
        lighting,
        setDetail({ shadowSize, plantShare, people: limit }: LevelSettings) {
            lighting.setShadowSize(shadowSize);
            planting.setShare(plantShare);
            crowd.setLimit(limit);
        },
        show({ rides, crowds, downtown }: ParkNow) {
            columns.show(rides);
            queues.show(rides);
            const gates = Math.max(crowds.dl, crowds.dca);
            crowd.setAmount({ ...crowds, gates, downtown });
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

export function startPark(options: ParkOptions): { stop(): void } {
    const { canvas, store, calm, onLost } = options;
    const small = window.innerWidth <= SMALL_SCREEN;
    const governor = governorFor(window.location.search, small);
    let level = governor.level();
    const park = buildPark(options.map, small, calm, LEVELS[level].people);
    const { scene, uniforms, lighting, columns } = park;
    const renderer = createRenderer(canvas);
    const viewer = createViewer(canvas, calm);
    const labels = createLabels(options.labels, options.map);
    const listeners = new AbortController();
    const { signal } = listeners;
    let before = 0;
    let frames = 0;
    let current = parkNow(undefined, 0);

    function resize(): void {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        const settings = LEVELS[level];
        canvas.dataset.quality = level;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, settings.pixelRatio);
        park.setDetail(settings);
        renderer.resize(width, height, pixelRatio, settings);
        uniforms.pointSize.value = height * pixelRatio * 1.45;
        viewer.resize(width / height);
        labels.measure();
    }

    function govern(ms: number): void {
        const next = governor.frame(ms);
        if (next === level) return;
        level = next;
        resize();
    }

    function draw(at: number): void {
        const elapsed = Math.max(at - before, 0);
        const step = Math.min(elapsed / 1000, LONGEST_STEP);
        before = at;
        govern(elapsed);
        if (governor.timing()) return;
        if (!calm) {
            uniforms.time.value += step;
            if (current.lamps > 0.1) park.move(uniforms.time.value);
        }
        viewer.move(step);
        columns.move(step);
        uniforms.lamps.value = current.lamps;
        const { exposure, night } = lighting.update(Date.now(), current.cloud, viewer.pullBack());
        renderer.render(scene, viewer.camera, exposure, night);
        if (frames++ % 2 === 0) labels.place(viewer.camera, columns.topOf);
    }

    function update({ snapshot, now }: AppState): void {
        current = parkNow(snapshot, now);
        park.show(current);
        labels.show(current.rides);
        labels.measure();
    }

    function stop(): void {
        loop.stop();
        listeners.abort();
        viewer.stop();
        stopUpdates();
        labels.stop();
        dispose(
            scene,
            [uniforms.groundMap, uniforms.lampMap, uniforms.shadeMap].map((u) => u.value),
        );
        renderer.dispose();
    }

    function fail(): void {
        stop();
        onLost();
    }

    const loop = createLoop(draw, fail);
    const run = () => {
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
    document.addEventListener('visibilitychange', run, { signal });
    resize();
    // Text changes size when its font arrives, which moves the areas labels must avoid.
    void document.fonts.ready.then(() => signal.aborted || labels.measure());
    update(store.get());
    run();
    return { stop };
}
