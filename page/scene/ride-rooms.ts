import { Group, type Mesh } from 'three';

import type { Pose, Room, RoomName } from './ride-path';
import { buildRoom, type Dress } from './room';
import { createRoomCar } from './room-car';
import { ROOMS_OF_THE_INCREDICOASTER } from './rooms-incredicoaster';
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
};
// Where no car of the park's own goes.
const NEEDS_CAR: ReadonlySet<RoomName> = new Set(['town', 'caverns']);

export interface Rooms {
    readonly object: Group;
    // Shows only the room that the guest is in.
    show(pose: Pose): void;
    dispose(): void;
}

// The insides of one ride, which nobody can see but those who ride along on it.
export function createRooms(rooms: readonly Room[]): Rooms {
    const meshes: Mesh[] = rooms.map((room) => buildRoom(room, DRESSES[room.name]));
    const car = rooms.some(({ name }) => NEEDS_CAR.has(name)) ? createRoomCar() : undefined;
    const object = new Group().add(...meshes, ...(car ? [car.object] : []));
    object.name = 'rooms';
    return {
        object,
        show(pose) {
            meshes.forEach((mesh, i) => (mesh.visible = i === pose.room));
            const name = pose.room === undefined ? undefined : rooms[pose.room]?.name;
            car?.place(pose, name !== undefined && NEEDS_CAR.has(name));
        },
        dispose() {
            for (const mesh of [...meshes, ...(car ? [car.mesh] : [])]) {
                mesh.geometry.dispose();
                [mesh.material].flat().forEach((material) => material.dispose());
            }
        },
    };
}
