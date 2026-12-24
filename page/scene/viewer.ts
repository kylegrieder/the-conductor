import { PerspectiveCamera } from 'three';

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

export const SMALL_SCREEN = 820;
const CAMERA_SPEED = 2.3;

export interface Viewer {
    readonly camera: PerspectiveCamera;
    pullBack(): number;
    resize(aspect: number): void;
    move(step: number): void;
    stop(): void;
}

// Turns the visitor's moves into a camera that glides after them, or jumps when motion is reduced.
export function createViewer(canvas: HTMLCanvasElement, calm: boolean): Viewer {
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 1200);
    const small = () => window.innerWidth <= SMALL_SCREEN;
    const pullBack = () => pullBackFor(camera.aspect, small());
    let goal = WHOLE_RESORT;
    let shown = goal;
    let untouchedFor = 0;
    const stop = listenForMoves(canvas, (change) => {
        goal = moved(goal, change, pullBack());
        untouchedFor = 0;
    });
    return {
        camera,
        pullBack,
        stop,
        resize(aspect) {
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
        },
        move(step) {
            untouchedFor += step;
            if (!calm) goal = drifted(goal, untouchedFor, step);
            shown = eased(shown, goal, calm ? 1 : 1 - Math.exp(-step * CAMERA_SPEED));
            const view = fitted(shown, camera.aspect, small());
            camera.position.set(...eyeOf(view));
            camera.lookAt(view.x, view.y, view.z);
            camera.updateMatrixWorld();
        },
    };
}
