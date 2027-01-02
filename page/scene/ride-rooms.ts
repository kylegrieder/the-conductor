import { Group, type Mesh, type Object3D } from 'three';

import { EMPTY_LAYER, INDOOR_LAYER } from './ride-layers';
import type { Pose, Room, RoomName } from './ride-path';
import { buildRoom, type Dress } from './room';
import { createRoomCar } from './room-car';
import { ROOMS_OF_THE_INCREDICOASTER } from './rooms-incredicoaster';
import { ROOMS_OF_THE_MATTERHORN } from './rooms-matterhorn';
import { ROOMS_OF_THE_RACE } from './rooms-racers';
import { ROOMS_OF_THE_RAILROAD } from './rooms-railroad';
import { ROOMS_OF_THUNDER } from './rooms-thunder';
import { PASSAGES } from './rooms-plain';

const DRESSES: Readonly<Record<RoomName, Dress>> = {
    ...PASSAGES,
    ...ROOMS_OF_THE_RAILROAD,
    ...ROOMS_OF_THUNDER,
    ...ROOMS_OF_THE_INCREDICOASTER,
    ...ROOMS_OF_THE_RACE,
    ...ROOMS_OF_THE_MATTERHORN,
};
// Where no car of the park's own goes.
const NEEDS_CAR: ReadonlySet<RoomName> = new Set(['town', 'caverns']);

export interface Rooms {
    readonly object: Group;
    // Builds one more room, and tells whether there are none left to build.
    build(): boolean;
    // Shows only the room that the guest is in.
    show(pose: Pose): void;
    // What the camera should draw there.
    layerOf(room: number | undefined): number;
    dispose(): void;
}

// The insides of one ride, which nobody can see but those who ride along on it.
export function createRooms(rooms: readonly Room[]): Rooms {
    const meshes: Mesh[] = [];
    const object = new Group();
    object.name = 'rooms';
    const car = rooms.some(({ name }) => NEEDS_CAR.has(name)) ? createRoomCar() : undefined;
    const needsCar = (room: number | undefined) => {
        const name = room === undefined ? undefined : rooms[room]?.name;
        return name !== undefined && NEEDS_CAR.has(name);
    };
    const add = (part: Object3D) => {
        part.traverse(({ layers }) => {
            layers.set(INDOOR_LAYER);
            layers.enable(EMPTY_LAYER);
        });
        object.add(part);
    };
    return {
        object,
        build() {
            const room = rooms[meshes.length];
            if (!room) return true;
            const mesh = buildRoom(room, DRESSES[room.name]);
            mesh.visible = false;
            meshes.push(mesh);
            add(mesh);
            if (meshes.length < rooms.length) return false;
            if (car) add(car.object);
            return true;
        },
        show(pose) {
            meshes.forEach((mesh, i) => (mesh.visible = i === pose.room));
            car?.place(pose, needsCar(pose.room));
        },
        layerOf(room) {
            if (room === undefined) return 0;
            return needsCar(room) ? EMPTY_LAYER : INDOOR_LAYER;
        },
        dispose() {
            for (const mesh of [...meshes, ...(car ? [car.mesh] : [])]) {
                mesh.geometry.dispose();
                [mesh.material].flat().forEach((material) => material.dispose());
            }
        },
    };
}
