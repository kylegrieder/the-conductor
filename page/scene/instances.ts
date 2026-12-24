import {
    Color,
    InstancedMesh,
    Matrix4,
    Quaternion,
    Vector3,
    type BufferGeometry,
    type Material,
} from 'three';

import type { Vec3 } from './astronomy';

export interface Instance {
    readonly at: Vec3;
    readonly size: Vec3;
    readonly turn?: number;
    readonly colour?: Color;
}

const UP = new Vector3(0, 1, 0);

export function instanced(
    geometry: BufferGeometry,
    material: Material,
    list: readonly Instance[],
): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, list.length);
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    list.forEach(({ at, size, turn = 0, colour }, i) => {
        rotation.setFromAxisAngle(UP, turn);
        mesh.setMatrixAt(i, matrix.compose(new Vector3(...at), rotation, new Vector3(...size)));
        if (colour) mesh.setColorAt(i, colour);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
}
