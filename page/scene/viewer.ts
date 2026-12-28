import { PerspectiveCamera } from 'three';

import { SMALL_SCREEN } from '../view';
import {
    drifted,
    eased,
    eyeOf,
    FIELD_OF_VIEW,
    fitted,
    listenForMoves,
    type Move,
    moved,
    type Orbit,
    pullBackFor,
    WHOLE_RESORT,
} from './camera';

const CAMERA_SPEED = 2.3;
// Where motion is reduced the camera changes place now and then instead of gliding along.
const CALM_STRIDE = 7;

export interface Spot {
    readonly x: number;
    readonly z: number;
}

export interface Viewer {
    readonly camera: PerspectiveCamera;
    pullBack(): number;
    // Where the camera is now, before it is pulled back to fit the screen.
    orbit(): Orbit;
    resize(aspect: number): void;
    move(step: number): void;
    flyTo(view: Orbit): void;
    // Keeps up with something that moves, from wherever the visitor has turned the camera.
    follow(spot: Spot | undefined): void;
    // Leaves the view where it was going, whatever the visitor does, while the camera is elsewhere.
    rest(resting: boolean): void;
    // Starts low and close, so the opening shot rises over the park.
    swoop(): void;
    stop(): void;
}

// Turns the visitor's moves into a camera that glides after them, or jumps when motion is reduced.
export function createViewer(
    canvas: HTMLCanvasElement,
    calm: boolean,
    onMove: (move: Move) => void,
    held: () => boolean,
): Viewer {
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 1200);
    const small = () => window.innerWidth <= SMALL_SCREEN;
    const pullBack = () => pullBackFor(camera.aspect, small());
    let goal = WHOLE_RESORT;
    let shown = goal;
    let untouchedFor = 0;
    let followed: Spot | undefined;
    let resting = false;
    const stop = listenForMoves(canvas, (change) => {
        if (resting) return;
        goal = moved(goal, change, pullBack());
        untouchedFor = 0;
        onMove(change);
    });
    return {
        camera,
        pullBack,
        orbit: () => shown,
        stop,
        flyTo(view) {
            goal = view;
            untouchedFor = 0;
            followed = undefined;
        },
        follow(spot) {
            const from = followed;
            if (!spot || !from) {
                followed = spot;
                return;
            }
            const [dx, dz] = [spot.x - from.x, spot.z - from.z];
            if (calm && Math.hypot(dx, dz) < CALM_STRIDE) return;
            goal = { ...goal, x: goal.x + dx, z: goal.z + dz };
            followed = spot;
        },
        rest(now) {
            resting = now;
            untouchedFor = 0;
        },
        swoop() {
            goal = WHOLE_RESORT;
            shown = { ...goal, distance: goal.distance * 0.5, tilt: 0.24 };
        },
        resize(aspect) {
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
        },
        move(step) {
            untouchedFor = held() || resting ? 0 : untouchedFor + step;
            if (!calm) goal = drifted(goal, untouchedFor, step);
            shown = eased(shown, goal, calm ? 1 : 1 - Math.exp(-step * CAMERA_SPEED));
            const view = fitted(shown, camera.aspect, small());
            camera.position.set(...eyeOf(view));
            camera.lookAt(view.x, view.y, view.z);
            camera.updateMatrixWorld();
        },
    };
}
