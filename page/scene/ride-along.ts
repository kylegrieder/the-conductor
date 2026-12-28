import { Vector3 } from 'three';

import type { ResortMap } from '../map/types';
import type { RideAlongKey } from '../ride-alongs';
import type { Pose, RidePath } from './ride-path';
import type { Orbit } from './camera';
import type { Viewer } from './viewer';

const LOOK_SPEED = 0.004;
const KEY_TURN = 0.2;
const MOST_TILT = 1.1;
// A guest who has looked around faces the front again after this long.
const LOOKS_FOR_S = 3;
const LOOKS_BACK = 1.5;
const [NEAR, WIDE, TALL] = [0.02, 64, 80];
const BLINK_S = 0.7;
const UP = new Vector3(0, 1, 0);
const LOAD = async () => (await import('./ride-path')).ridePath;
const KEYS: Readonly<Record<string, readonly [turn: number, tilt: number]>> = {
    ArrowLeft: [KEY_TURN, 0],
    ArrowRight: [-KEY_TURN, 0],
    ArrowUp: [0, KEY_TURN],
    ArrowDown: [0, -KEY_TURN],
};

export interface RideAlong {
    // Boards a ride, changes to another, or gets off.
    board(key: RideAlongKey | undefined): void;
    // Moves the camera to its seat, after the viewer has placed it as usual.
    move(step: number, seconds: number): void;
    stop(): void;
}

export function createRideAlong(
    map: ResortMap,
    { camera, orbit, flyTo }: Viewer,
    canvas: HTMLCanvasElement,
    // Darkens the whole picture, from 0 to 1.
    dim: (dark: number) => void,
    // Called when the way that a ride goes could not be fetched.
    onMissing: () => void,
): RideAlong {
    const listeners = new AbortController();
    const { signal } = listeners;
    const pose: Pose = { eye: new Vector3(), ahead: new Vector3(), up: UP.clone(), dark: 0 };
    const [side, facing, target] = [new Vector3(), new Vector3(), new Vector3()];
    let path: RidePath | undefined;
    let wanted: RideAlongKey | undefined;
    let before: Orbit = orbit();
    let usual = { near: camera.near, fov: camera.fov };
    let look = { turn: 0, tilt: 0 };
    let idle = 0;
    let blink = 0;

    function setLens({ near, fov }: { readonly near: number; readonly fov: number }): void {
        if (camera.near === near && camera.fov === fov) return;
        Object.assign(camera, { near, fov });
        camera.updateProjectionMatrix();
    }

    function lookBy(turn: number, tilt: number): void {
        look = {
            turn: look.turn + turn,
            tilt: Math.min(MOST_TILT, Math.max(-MOST_TILT, look.tilt + tilt)),
        };
        idle = 0;
    }

    function faceFront(step: number): void {
        idle += step;
        if (!path || idle < LOOKS_FOR_S) return;
        const by = 1 - Math.exp(-step * LOOKS_BACK);
        // The short way round, for somebody who has turned right about.
        const away = look.turn - path.turn;
        const near = Math.atan2(Math.sin(away), Math.cos(away));
        look = { turn: path.turn + near * (1 - by), tilt: look.tilt * (1 - by) };
    }

    // Safari does not say how far a finger has moved, so that is worked out here.
    let finger: { readonly x: number; readonly y: number } | undefined;
    canvas.addEventListener(
        'pointerdown',
        ({ clientX: x, clientY: y }) => {
            finger = { x, y };
        },
        { signal },
    );
    canvas.addEventListener(
        'pointermove',
        ({ buttons, clientX: x, clientY: y }) => {
            if (!path || !buttons || !finger) return;
            lookBy((x - finger.x) * LOOK_SPEED, (y - finger.y) * LOOK_SPEED);
            finger = { x, y };
        },
        { signal },
    );
    window.addEventListener(
        'keydown',
        (event) => {
            const way = KEYS[event.code];
            if (!path || !way || event.target instanceof HTMLSelectElement) return;
            event.preventDefault();
            lookBy(...way);
        },
        { signal },
    );

    function getOff(): void {
        if (!path) return;
        path = undefined;
        setLens(usual);
        camera.up.copy(UP);
        dim(0);
        flyTo(before);
    }

    async function getOn(key: RideAlongKey): Promise<void> {
        const ridePath = await LOAD();
        // The visitor may have got off or changed rides while this was fetched.
        if (wanted !== key || signal.aborted) return;
        if (!path) {
            before = orbit();
            usual = { near: camera.near, fov: camera.fov };
        }
        path = ridePath(key, map);
        look = { turn: path.turn, tilt: 0 };
        blink = 1;
    }

    return {
        board(key) {
            wanted = key;
            if (!key) return getOff();
            getOn(key).catch((error: unknown) => {
                console.warn('The ride along could not start', error);
                if (wanted === key) onMissing();
            });
        },
        move(step, seconds) {
            if (!path) return;
            // An upright phone would otherwise see little more than the track.
            setLens({ near: NEAR, fov: camera.aspect < 1 ? TALL : WIDE });
            faceFront(step);
            const { eye, ahead, up, dark } = path.poseAt(seconds, pose);
            side.crossVectors(ahead, up).normalize();
            facing.copy(ahead).applyAxisAngle(up, look.turn);
            side.applyAxisAngle(up, look.turn);
            facing.applyAxisAngle(side, look.tilt);
            camera.position.copy(eye);
            camera.up.copy(up);
            camera.lookAt(target.copy(eye).add(facing));
            camera.updateMatrixWorld();
            blink = Math.max(0, blink - step / BLINK_S);
            dim(Math.max(dark, blink));
        },
        stop: () => listeners.abort(),
    };
}
