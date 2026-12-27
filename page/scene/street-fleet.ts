import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type Object3D } from 'three';

import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { addHorse, addHorseLeg, BODIES, HIP_HEIGHT, HORSE_HIPS } from './street-models';
import { STREET_VEHICLES } from './street-route';
import { TRIMMINGS } from './street-trimmings';

const STRIDE = 0.17;
// A horse walks faster than the park's clock would have it cover the ground.
const SWING = 0.42;

function model(uniforms: Uniforms, draw: (put: Put) => void) {
    const pieces = createPieces();
    draw(pieces.group(0, 0));
    const mesh = pieces.build(uniforms);
    // The shadows are drawn less often than the vehicles move
    mesh.castShadow = false;
    return mesh;
}

function createHorse(uniforms: Uniforms) {
    const object = new Group().add(model(uniforms, addHorse));
    const leg = model(uniforms, addHorseLeg);
    const legs = new InstancedMesh(leg.geometry, leg.material, HORSE_HIPS.length);
    legs.frustumCulled = false;
    object.add(legs);
    const [turn, matrix, at] = [new Quaternion(), new Matrix4(), new Vector3()];
    const [side, one] = [new Vector3(1, 0, 0), new Vector3(1, 1, 1)];
    return {
        object,
        walk(metres: number) {
            HORSE_HIPS.forEach(([x, z, phase], i) => {
                const swing = Math.sin((metres / STRIDE) * Math.PI * 2 + phase) * SWING;
                turn.setFromAxisAngle(side, swing);
                legs.setMatrixAt(i, matrix.compose(at.set(x, HIP_HEIGHT, z), turn, one));
            });
            legs.instanceMatrix.needsUpdate = true;
        },
    };
}

export interface Fleet {
    readonly bodies: readonly Object3D[];
    // Shown for the holidays, and carried by the bodies
    readonly trimmings: readonly Object3D[];
    readonly horse: { readonly object: Object3D; walk(metres: number): void };
}

export function buildFleet(uniforms: Uniforms): Fleet {
    const bodies = STREET_VEHICLES.map(({ name }) => model(uniforms, BODIES[name]));
    const trimmings = STREET_VEHICLES.flatMap(({ name }, i) => {
        const draw = TRIMMINGS[name];
        if (!draw) return [];
        // In a group, because the drawing as lines hides and shows the meshes themselves
        const trimming = new Group().add(model(uniforms, draw));
        bodies[i]?.add(trimming);
        return [trimming];
    });
    return { bodies, trimmings, horse: createHorse(uniforms) };
}
