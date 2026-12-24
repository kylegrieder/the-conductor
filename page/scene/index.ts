import { Mesh, PerspectiveCamera, Points, Scene } from 'three';

import type { ResortMap } from '../map/types';
import { parkNow } from '../park-now';
import type { AppState, Store } from '../store';
import { createBuildings } from './buildings';
import {
    drifted,
    eased,
    eyeOf,
    FIELD_OF_VIEW,
    fitted,
    listenForMoves,
    moved,
    pullBackFor,
    WHOLE_RESORT,
} from './camera';
import { createGround } from './ground';
import { createLandmarks } from './landmarks';
import { createLighting } from './lighting';
import { createLoop } from './loop';
import { createUniforms } from './materials';
import { createPlanting } from './planting';
import { createRandom } from './random';
import { createRenderer } from './renderer';
import { createTracks } from './tracks';

export interface ParkOptions {
    readonly canvas: HTMLCanvasElement;
    readonly map: ResortMap;
    readonly store: Store<AppState>;
    readonly calm: boolean;
    readonly onLost: () => void;
}

const SMALL_SCREEN = 820;
const CAMERA_SPEED = 2.3;
const LONGEST_STEP = 0.05;

function buildPark(map: ResortMap, small: boolean) {
    const uniforms = createUniforms();
    const random = createRandom(7);
    const scene = new Scene();
    const landmarks = createLandmarks(map, uniforms);
    const tracks = createTracks(map, uniforms);
    scene.add(
        createGround(map, uniforms, random, small),
        createBuildings(map, uniforms, random),
        createPlanting(map, uniforms, random),
        landmarks.object,
        tracks.object,
    );
    return {
        scene,
        uniforms,
        lighting: createLighting(scene, uniforms),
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
        [object.material].flat().forEach((material) => material.dispose());
    });
    textures.forEach((texture) => texture.dispose());
}

export function startPark({ canvas, map, store, calm, onLost }: ParkOptions): { stop(): void } {
    const small = window.innerWidth <= SMALL_SCREEN;
    const { scene, uniforms, lighting, move } = buildPark(map, small);
    const renderer = createRenderer(canvas);
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 1200);
    const listeners = new AbortController();
    const { signal } = listeners;
    let goal = WHOLE_RESORT;
    let shown = goal;
    let seconds = 0;
    let touchedAt = 0;
    let before = 0;
    let current = parkNow(store.get().snapshot, store.get().now);

    const pullBack = () => pullBackFor(camera.aspect, window.innerWidth <= SMALL_SCREEN);

    function resize(): void {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
        renderer.resize(width, height, pixelRatio);
        uniforms.pointSize.value = height * pixelRatio * 1.45;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }

    function draw(at: number): void {
        const step = Math.min(Math.max((at - before) / 1000, 0), LONGEST_STEP);
        before = at;
        if (!calm) {
            seconds += step;
            goal = drifted(goal, seconds - touchedAt, step);
            uniforms.time.value = seconds;
            if (current.lamps > 0.1) move(seconds);
        }
        shown = eased(shown, goal, calm ? 1 : 1 - Math.exp(-step * CAMERA_SPEED));
        const view = fitted(shown, camera.aspect, window.innerWidth <= SMALL_SCREEN);
        camera.position.set(...eyeOf(view));
        camera.lookAt(view.x, view.y, view.z);
        uniforms.lamps.value = current.lamps;
        const { exposure, night } = lighting.update(Date.now(), current.cloud, pullBack());
        renderer.render(scene, camera, exposure, night);
    }

    function stop(): void {
        loop.stop();
        listeners.abort();
        stopMoves();
        stopUpdates();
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
    const run = () => loop.run(!document.hidden);
    const stopMoves = listenForMoves(canvas, (change) => {
        goal = moved(goal, change, pullBack());
        touchedAt = seconds;
    });
    const stopUpdates = store.subscribe(({ snapshot, now }) => {
        current = parkNow(snapshot, now);
    });
    canvas.addEventListener('webglcontextlost', fail, { signal });
    window.addEventListener('resize', resize, { signal });
    document.addEventListener('visibilitychange', run, { signal });
    resize();
    run();
    return { stop };
}
