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
import { flattened, unflattened } from './flat-map';

const CAMERA_SPEED = 2.3;
// Fast enough that the one-hand map feels stuck to the finger.
const SLIDE_SPEED = 16;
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
    // Lays the map flat with north up, for one hand.
    setFlat(flat: boolean): void;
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
    let flat = false;
    let sliding = false;
    // North is kept on the turn that the camera is on, or the map would spin on the way.
    const settled = (view: Orbit) => (flat ? flattened(view, goal.turn) : view);
    const stop = listenForMoves(
        canvas,
        (change) => {
            if (resting) return;
            goal = settled(moved(goal, change, pullBack()));
            untouchedFor = 0;
            sliding = flat;
            onMove(change);
        },
        () => flat,
    );
    return {
        camera,
        pullBack,
        orbit: () => shown,
        stop,
        flyTo(view) {
            goal = settled(view);
            sliding = false;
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
        setFlat(next) {
            if (next === flat) return;
            flat = next;
            goal = flat ? flattened(goal) : unflattened(goal);
            sliding = false;
        },
        swoop() {
            goal = flat ? flattened(WHOLE_RESORT) : WHOLE_RESORT;
            shown = { ...WHOLE_RESORT, distance: WHOLE_RESORT.distance * 0.5, tilt: 0.24 };
        },
        resize(aspect) {
            camera.aspect = aspect;
            camera.updateProjectionMatrix();
        },
        move(step) {
            untouchedFor = held() || resting ? 0 : untouchedFor + step;
            if (!calm && !flat) goal = drifted(goal, untouchedFor, step);
            const speed = sliding ? SLIDE_SPEED : CAMERA_SPEED;
            shown = eased(shown, goal, calm ? 1 : 1 - Math.exp(-step * speed));
            const view = fitted(shown, camera.aspect, small());
            camera.position.set(...eyeOf(view));
            camera.lookAt(view.x, view.y, view.z);
            camera.updateMatrixWorld();
        },
    };
}
