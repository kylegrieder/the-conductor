import { InstancedMesh, Vector3, type Object3D, type Scene } from 'three';

import type { ResortMap } from '../map/types';
import type { RideAlongKey } from '../ride-alongs';
import { EMPTY_LAYER, INDOOR_LAYER } from './ride-layers';
import { createRideLook } from './ride-look';
import type { Pose, RidePath } from './ride-path';
import type { Rooms } from './ride-rooms';
import type { Viewer } from './viewer';

// Close enough to show the seats around, but no closer, or far-off paving starts to flicker.
const [NEAR, WIDE, TALL] = [0.05, 64, 80];
const BLINK_S = 0.7;
const UP = new Vector3(0, 1, 0);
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

// What guests ride in, which they can also see from inside a room.
const RIDING: ReadonlySet<string> = new Set(['trains', 'boats', 'whirls']);
function lightRooms(scene: Scene): void {
    scene.traverse((part: Object3D) => {
        if (RIDING.has(part.name)) part.traverse(({ layers }) => layers.enable(INDOOR_LAYER));
        if (!('isLight' in part)) return;
        part.layers.enable(INDOOR_LAYER);
        part.layers.enable(EMPTY_LAYER);
    });
}

// Two tracks cross inside the Matterhorn, where the rock would hide one from the other.
function hideOtherTrack(scene: Scene, inside: boolean): void {
    scene.getObjectByName('whirls')?.traverse((part) => {
        const own: unknown = part.userData.indoors;
        if (!(part instanceof InstancedMesh) || typeof own !== 'number') return;
        part.count = inside ? own : part.instanceMatrix.count;
    });
}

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
    let boardings = 0;
    let blink = 0;
    const look = createRideLook(canvas, () => path !== undefined, signal);

    function setLens({ near, fov }: { readonly near: number; readonly fov: number }): void {
        if (camera.near === near && camera.fov === fov) return;
        Object.assign(camera, { near, fov });
        camera.updateProjectionMatrix();
    }

    function enter(layer: number): void {
        camera.layers.set(layer);
        if (inside === layer > 0) return;
        inside = layer > 0;
        hideOtherTrack(scene, inside);
        onRoom(inside);
    }

    function leaveRooms(): void {
        enter(0);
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
        const boarding = ++boardings;
        const { ridePath, createRooms } = await LOAD();
        // The visitor may have got off or changed rides while this was fetched.
        if (!wanted || boarding !== boardings || signal.aborted) return;
        path = ridePath(key, map);
        leaveRooms();
        rooms = createRooms(path.rooms);
        scene.add(rooms.object);
        lightRooms(scene);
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
            // One in each frame, so that a slow phone never stands still for all of them.
            const ready = rooms?.build() ?? true;
            enter(rooms?.layerOf(room) ?? 0);
            rooms?.show(pose);
            side.crossVectors(ahead, up).normalize().applyAxisAngle(up, turn);
            facing.copy(ahead).applyAxisAngle(up, turn).applyAxisAngle(side, tilt);
            camera.position.copy(eye);
            camera.up.copy(up);
            camera.lookAt(target.copy(eye).add(facing));
            camera.updateMatrixWorld();
            if (ready) blink = Math.max(0, blink - step / BLINK_S);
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
