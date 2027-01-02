import {
    BoxGeometry,
    CylinderGeometry,
    Group,
    Mesh,
    MeshBasicMaterial,
    type BufferGeometry,
} from 'three';

import { createPieces } from './pieces';
import type { Pose } from './ride-path';

const SEAT_UP = 0.155;

function carShape(): BufferGeometry {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(new BoxGeometry(0.15, 0.05, 0.38), '#4d1113', [0, 0.06, 0.01]);
    put(new BoxGeometry(0.13, 0.012, 0.13), '#611a1c', [0, 0.09, 0.13]);
    put(new BoxGeometry(0.13, 0.035, 0.012), '#4b575c', [0, 0.1, 0.06]);
    put(new BoxGeometry(0.11, 0.05, 0.02), '#2c2624', [0, 0.09, 0.03]);
    for (const side of [-0.07, 0.07]) {
        const wheel = new CylinderGeometry(0.03, 0.03, 0.03, 10).rotateZ(Math.PI / 2);
        put(wheel, '#171717', [side, 0.03, 0.13]);
    }
    return pieces.merged() ?? new BoxGeometry();
}

// The car round a guest, indoors where none of the park's own cars go.
export function createRoomCar() {
    const mesh = new Mesh(carShape(), new MeshBasicMaterial({ vertexColors: true }));
    const object = new Group().add(mesh);
    return {
        object,
        mesh,
        place({ eye, ahead }: Pose, seen: boolean): void {
            object.visible = seen;
            object.position.copy(eye);
            object.position.y -= SEAT_UP;
            object.rotation.y = Math.atan2(ahead.x, ahead.z);
        },
    };
}
