import { Vector3, type Object3D, type Scene } from 'three';

import type { ResortMap } from '../map/types';
import type { RideAlongKey } from '../ride-alongs';
import { createRideLook } from './ride-look';
import type { Pose, RidePath } from './ride-path';
import type { Rooms } from './ride-rooms';
import type { Viewer } from './viewer';

// Close enough to show the seats around, but no closer, or far-off paving starts to flicker.
const [NEAR, WIDE, TALL] = [0.05, 64, 80];
const BLINK_S = 0.7;
const UP = new Vector3(0, 1, 0);
// What is drawn in the rooms of a ride, which is its vehicles and the room alone.
export const INDOORS = 1;
const LOAD = async () => {
    const [{ ridePath }, { createRooms }] = await Promise.all([
        import('./ride-path'),
        import('./ride-rooms'),
    ]);
    return { ridePath, createRooms };
};

export interface RideAlong {
    // Boards a ride, changes to another, or gets off.
    board(key: RideAlongKey | undefined): void;
    // Moves the camera to its seat, after the viewer has placed it as usual.
    move(step: number, seconds: number): void;
    stop(): void;
}

interface Calls {
    // Darkens the whole picture, from 0 to 1.
    dim(dark: number): void;
    // Tells when the guest goes into a room of the ride or comes out again.
    onRoom(inside: boolean): void;
    // The way that a ride goes could not be fetched.
    onMissing(): void;
}

const showIndoors = (part: Object3D) => part.layers.enable(INDOORS);

export function createRideAlong(
    map: ResortMap,
    scene: Scene,
    { camera, rest }: Viewer,
    canvas: HTMLCanvasElement,
    { dim, onRoom, onMissing }: Calls,
): RideAlong {
    const listeners = new AbortController();
    const { signal } = listeners;
    const pose: Pose = { eye: new Vector3(), ahead: new Vector3(), up: UP.clone(), dark: 0 };
    const [side, facing, target] = [new Vector3(), new Vector3(), new Vector3()];
    const usual = { near: camera.near, fov: camera.fov };
    let path: RidePath | undefined;
    let rooms: Rooms | undefined;
    let inside = false;
    let wanted: RideAlongKey | undefined;
    let blink = 0;
    const look = createRideLook(canvas, () => path !== undefined, signal);

    function setLens({ near, fov }: { readonly near: number; readonly fov: number }): void {
        if (camera.near === near && camera.fov === fov) return;
        Object.assign(camera, { near, fov });
        camera.updateProjectionMatrix();
    }

    function enter(into: boolean): void {
        if (inside === into) return;
        inside = into;
        camera.layers.set(into ? INDOORS : 0);
        onRoom(into);
    }

    function leaveRooms(): void {
        enter(false);
        if (rooms) scene.remove(rooms.object);
        rooms?.dispose();
        rooms = undefined;
    }

    function getOff(): void {
        rest(false);
        if (!path) return;
        path = undefined;
        leaveRooms();
        setLens(usual);
        camera.up.copy(UP);
        dim(0);
    }

    async function getOn(key: RideAlongKey): Promise<void> {
        const { ridePath, createRooms } = await LOAD();
        // The visitor may have got off or changed rides while this was fetched.
        if (wanted !== key || signal.aborted) return;
        path = ridePath(key, map);
        leaveRooms();
        rooms = createRooms(path.rooms);
        scene.add(rooms.object);
        rooms.object.traverse((part) => part.layers.set(INDOORS));
        scene.traverse((part) => {
            const lights = 'isLight' in part;
            if (lights || part.name === 'trains') part.traverse(showIndoors);
        });
        look.face(path.turn);
        blink = 1;
    }

    return {
        board(key) {
            wanted = key;
            if (!key) return getOff();
            rest(true);
            getOn(key).catch((error: unknown) => {
                console.warn('The ride along could not start', error);
                if (wanted === key) onMissing();
            });
        },
        move(step, seconds) {
            if (!path) return;
            // An upright phone would otherwise see little more than the track.
            setLens({ near: NEAR, fov: camera.aspect < 1 ? TALL : WIDE });
            const { turn, tilt } = look.move(step);
            const { eye, ahead, up, dark, room } = path.poseAt(seconds, pose);
            enter(room !== undefined);
            rooms?.show(pose);
            side.crossVectors(ahead, up).normalize().applyAxisAngle(up, turn);
            facing.copy(ahead).applyAxisAngle(up, turn).applyAxisAngle(side, tilt);
            camera.position.copy(eye);
            camera.up.copy(up);
            camera.lookAt(target.copy(eye).add(facing));
            camera.updateMatrixWorld();
            blink = Math.max(0, blink - step / BLINK_S);
            dim(Math.max(dark, blink));
        },
        stop() {
            listeners.abort();
            path = undefined;
            leaveRooms();
            dim(0);
        },
    };
}
