import { InstancedMesh, Matrix4, Mesh, type Object3D } from 'three';
import { vi } from 'vitest';

import type { ResortMap } from '../page/map/types';
import { buildingMesh, roofUnits } from '../page/scene/building-mesh';
import { createGround } from '../page/scene/ground';
import { createUniforms } from '../page/scene/materials';
import { createPlanting } from '../page/scene/planting';
import { createRandom } from '../page/scene/random';

// A canvas that paints nothing, because tests have none and the painting itself is not looked at.
const blank = () => {
    const brush: object = new Proxy({}, { get: () => () => brush, set: () => true });
    return { width: 0, height: 0, getContext: () => brush };
};

// Every plant inside a box of the map, just as the page draws it on a large screen or a phone.
export function plantedOnPage(
    map: ResortMap,
    phone: boolean,
    here: (x: number, z: number) => boolean,
): readonly Mesh[] {
    const [random, uniforms] = [createRandom(7), createUniforms()];
    // These draw from the same dice before the planting does, in the order that the page builds them
    buildingMesh(map, random);
    roofUnits(map, random);
    vi.stubGlobal('document', { createElement: blank });
    createGround(map, uniforms, random, phone);
    vi.unstubAllGlobals();
    const grown: Mesh[] = [];
    createPlanting(map, uniforms, random).object.traverse((part: Object3D) => {
        if (!(part instanceof InstancedMesh)) return;
        const matrix = new Matrix4();
        for (let i = 0; i < part.count; i++) {
            part.getMatrixAt(i, matrix);
            if (!here(matrix.elements[12] ?? 0, matrix.elements[14] ?? 0)) continue;
            const plant = new Mesh(part.geometry, part.material);
            plant.name = part.geometry.hasAttribute('color') ? 'palm' : 'leaf';
            matrix.decompose(plant.position, plant.quaternion, plant.scale);
            grown.push(plant);
        }
    });
    return grown;
}
