import { Group, InstancedMesh, Matrix4, Object3D, Quaternion, Vector3, Vector4 } from 'three';

import { face } from './facing';
import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { addHorse, addHorseLeg, BODIES, HIP_HEIGHT, HORSE_HIPS } from './street-models';
import { placeOn, shareAt, STREET_VEHICLES, type StreetVehicle } from './street-route';

// The streetcar and its horse share one place on the rails, the car behind and the horse ahead.
const [CAR_BEHIND, HORSE_AHEAD, STRIDE] = [-0.17, 0.32, 0.17];
// A horse walks faster than the park's clock would have it cover the ground.
const SWING = 0.42;
const FADE_SECONDS = 0.8;

export interface StreetVehicles {
    readonly object: Group;
    // Where each one is and which way it faces, for guests to step out of the way of.
    readonly places: readonly Vector4[];
    move(time: number, step: number, running: boolean): void;
}

function model(uniforms: Uniforms, draw: (put: Put) => void) {
    const pieces = createPieces();
    draw(pieces.group(0, 0));
    return pieces.build(uniforms);
}

function createHorse(uniforms: Uniforms) {
    const object = new Group().add(model(uniforms, addHorse));
    const leg = model(uniforms, addHorseLeg);
    const legs = new InstancedMesh(leg.geometry, leg.material, HORSE_HIPS.length);
    legs.castShadow = true;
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

export function createStreetVehicles(uniforms: Uniforms): StreetVehicles {
    const object = new Group();
    object.name = 'street vehicles';
    const bodies = STREET_VEHICLES.map(({ name }) => model(uniforms, BODIES[name]));
    const horse = createHorse(uniforms);
    object.add(...bodies, horse.object);
    const places = STREET_VEHICLES.map(() => new Vector4(0, 9999, 0, 1));
    let shown = 0;

    function stand(piece: Object3D, vehicle: StreetVehicle, share: number, by: number): void {
        const { at, ahead } = placeOn(vehicle, share, by, vehicle.length * 0.4);
        piece.position.copy(at);
        face(piece.quaternion, ahead);
        piece.scale.setScalar(Math.max(shown, 0.001));
    }

    return {
        object,
        places,
        move(time, step, running) {
            const change = step / FADE_SECONDS;
            shown = Math.min(1, Math.max(0, shown + (running ? change : -change)));
            object.visible = shown > 0;
            STREET_VEHICLES.forEach((vehicle, i) => {
                const [body, place] = [bodies[i], places[i]];
                if (!body || !place) return;
                if (!object.visible) return void place.set(0, 9999, 0, 1);
                const share = shareAt(vehicle, time);
                const pulled = vehicle.name === 'streetcar';
                stand(body, vehicle, share, pulled ? CAR_BEHIND : 0);
                if (pulled) {
                    stand(horse.object, { ...vehicle, length: 0.3 }, share, HORSE_AHEAD);
                    horse.walk(share * vehicle.curve.getLength());
                }
                const { at, ahead } = placeOn(vehicle, share, 0, vehicle.length * 0.4);
                place.set(at.x, at.z, ahead.x, ahead.z);
            });
        },
    };
}
