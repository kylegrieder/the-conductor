import {
    BoxGeometry,
    CylinderGeometry,
    Group,
    IcosahedronGeometry,
    InstancedMesh,
    Matrix4,
    Quaternion,
    SphereGeometry,
    Vector3,
    type Object3D,
} from 'three';

import { STATION } from './big-thunder';
import { thunderCurve } from './big-thunder-track';
import { evenPace } from './even-pace';
import { face } from './facing';
import type { Uniforms } from './materials';
import { createPieces, type Pieces, type Put } from './pieces';
import { shareNear } from './ride-hours';
import { addTimber } from './timber';
import { TRAIN_SPEEDS } from './train-speeds';

const SIDES = [-1, 1] as const;
const [RED, IRON, BRASS, GREEN] = ['#c4242f', '#1f2123', '#d9a83c', '#1d5a48'];
const [ROOF, GLASS, ORANGE, BRACE] = ['#8d7f8b', '#26302f', '#d98222', '#b2611a'];
const GUESTS = ['#d8453a', '#2f6fb0', '#f0ece2', '#5a9a62', '#8a5fa8', '#e0b23c'];

export const MINE_TRAINS = 3;
export const ORE_CARS = 5;
export const CAR_PITCH = 0.28;
// From the middle of the engine to the middle of the first car.
export const FIRST_CAR = 0.32;
const CAR = { long: 0.255, wide: 0.112, floor: 0.034, top: 0.088 } as const;

const lying = (radius: number, long: number, sides = 10) =>
    new CylinderGeometry(radius, radius, long, sides).rotateX(Math.PI / 2);
const wheel = (radius: number) =>
    new CylinderGeometry(radius, radius, 0.012, 10).rotateZ(Math.PI / 2);

function addBoiler(put: Put): void {
    put(new BoxGeometry(0.066, 0.02, 0.32), IRON, [0, 0.045, 0]);
    put(lying(0.036, 0.14), RED, [0, 0.094, 0.028]);
    for (const z of [-0.03, 0.028, 0.088]) put(lying(0.0368, 0.006), BRASS, [0, 0.094, z]);
    put(lying(0.034, 0.036), IRON, [0, 0.094, 0.115]);
    // The red dome, and the black stack that opens like a funnel
    put(new CylinderGeometry(0.016, 0.019, 0.024, 8), RED, [0, 0.138, 0.018]);
    put(new SphereGeometry(0.016, 8, 4, 0, 7, 0, Math.PI / 2), RED, [0, 0.15, 0.018]);
    put(new CylinderGeometry(0.012, 0.014, 0.036, 8), IRON, [0, 0.142, 0.112]);
    put(new CylinderGeometry(0.029, 0.012, 0.02, 8), IRON, [0, 0.166, 0.112]);
    put(new CylinderGeometry(0.02, 0.029, 0.006, 8), IRON, [0, 0.178, 0.112]);
    // The lantern with the train's number
    put(new BoxGeometry(0.026, 0.034, 0.024), RED, [0, 0.147, 0.146]);
    put(new BoxGeometry(0.016, 0.018, 0.004), '#fff0c0', [0, 0.147, 0.159]);
}

function addRunningGear(put: Put): void {
    put(new BoxGeometry(0.1, 0.016, 0.014), RED, [0, 0.05, 0.158]);
    const slats = new CylinderGeometry(0.02, 0.064, 0.03, 4, 1).rotateY(Math.PI / 4);
    put(slats.scale(1, 1, 0.6), IRON, [0, 0.032, 0.152]);
    for (const side of SIDES) {
        put(wheel(0.032), RED, [side * 0.044, 0.046, 0.02]);
        put(wheel(0.01), BRASS, [side * 0.049, 0.046, 0.02]);
        for (const z of [0.115, -0.115]) put(wheel(0.018), RED, [side * 0.042, 0.032, z]);
        put(lying(0.014, 0.04, 8), RED, [side * 0.05, 0.06, 0.1]);
        put(new BoxGeometry(0.006, 0.007, 0.09), '#b9bec2', [side * 0.053, 0.05, 0.05]);
    }
}

function addCab(put: Put): void {
    put(new BoxGeometry(0.096, 0.058, 0.108), GREEN, [0, 0.077, -0.106]);
    put(new BoxGeometry(0.086, 0.05, 0.096), GLASS, [0, 0.129, -0.106]);
    for (const side of SIDES) {
        for (const z of [-0.056, -0.106, -0.156])
            put(new BoxGeometry(0.009, 0.05, 0.009), GREEN, [side * 0.0435, 0.129, z]);
        put(new BoxGeometry(0.097, 0.01, 0.01), GREEN, [0, 0.152, -0.106 + side * 0.05]);
    }
    const arch = new CylinderGeometry(0.06, 0.06, 0.134, 10, 1, false, Math.PI / 2, Math.PI);
    put(arch.rotateX(Math.PI / 2).scale(1, 0.45, 1), ROOF, [0, 0.154, -0.106]);
}

// An open ore car of orange boards, with three rows of two.
function addOreCar(put: Put): void {
    const { long, wide, floor, top } = CAR;
    const middle = (floor + top) / 2;
    put(new BoxGeometry(wide, 0.012, long), BRACE, [0, floor, 0]);
    put(new BoxGeometry(0.03, 0.012, CAR_PITCH), IRON, [0, 0.03, 0]);
    for (const end of SIDES)
        put(new BoxGeometry(wide, top - floor, 0.008), ORANGE, [0, middle, end * (long / 2)]);
    for (const side of SIDES) {
        const x = (side * wide) / 2;
        put(new BoxGeometry(0.006, top - floor, long), ORANGE, [x, middle, 0]);
        put(new BoxGeometry(0.012, 0.007, long + 0.008), BRACE, [x, top, 0]);
        const out = x + side * 0.004;
        for (const z of [-0.125, -0.042, 0.042, 0.125])
            put(new BoxGeometry(0.005, top - floor, 0.01), BRACE, [out, middle, z]);
        for (const z of [-0.083, 0, 0.083]) {
            addTimber(put, BRACE, [out, floor, z - 0.036], [out, top, z + 0.036], 0.006);
            addTimber(put, BRACE, [out, top, z - 0.036], [out, floor, z + 0.036], 0.006);
        }
        for (const z of [-0.08, 0.08]) put(wheel(0.018), IRON, [side * 0.042, 0.03, z]);
    }
    for (const [row, z] of [0.07, -0.013, -0.096].entries()) {
        put(new BoxGeometry(wide - 0.012, 0.05, 0.01), '#4a3226', [0, 0.078, z - 0.018]);
        for (const [i, side] of SIDES.entries()) {
            const shirt = GUESTS[(row * 2 + i) % GUESTS.length] ?? RED;
            put(new BoxGeometry(0.032, 0.046, 0.02), shirt, [side * 0.026, 0.087, z]);
            put(new IcosahedronGeometry(0.0125, 0), '#d9a27c', [side * 0.026, 0.123, z]);
        }
    }
}

function instances(
    name: string,
    count: number,
    uniforms: Uniforms,
    add: (put: Put) => void,
): InstancedMesh {
    const pieces: Pieces = createPieces();
    add(pieces.group(0, 0));
    const { geometry, material } = pieces.build(uniforms);
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    return mesh;
}

export interface MineTrains {
    readonly object: Object3D;
    // At rest, one train stands at the station and the others are put away.
    move(seconds: number, resting?: boolean): void;
}

// Big Thunder Mountain Railroad's: a red and green engine with five ore cars, as in photographs.
export function createMineTrains(uniforms: Uniforms): MineTrains {
    const curve = evenPace(thunderCurve());
    const length = curve.getLength();
    const engines = instances('mine-engines', MINE_TRAINS, uniforms, (put) => {
        addBoiler(put);
        addRunningGear(put);
        addCab(put);
    });
    const cars = instances('ore-cars', MINE_TRAINS * ORE_CARS, uniforms, addOreCar);
    const [at, ahead, size] = [new Vector3(), new Vector3(), new Vector3(1, 1, 1)];
    const [rotation, matrix] = [new Quaternion(), new Matrix4()];

    const stand = (mesh: InstancedMesh, index: number, distance: number) => {
        const along = (((distance / length) % 1) + 1) % 1;
        curve.getPointAt(along, at);
        curve.getTangentAt(along, ahead);
        face(rotation, ahead);
        mesh.setMatrixAt(index, matrix.compose(at, rotation, size));
    };
    const berth =
        shareNear(curve, [STATION.x, STATION.z]) * length +
        (FIRST_CAR + (ORE_CARS - 1) * CAR_PITCH) / 2;
    const move = (seconds: number, resting = false) => {
        for (let train = 0; train < MINE_TRAINS; train++) {
            const running = seconds * TRAIN_SPEEDS.thunder - (train * length) / MINE_TRAINS;
            const front = resting ? berth : running;
            size.setScalar(resting && train > 0 ? 0 : 1);
            stand(engines, train, front);
            for (let car = 0; car < ORE_CARS; car++)
                stand(cars, train * ORE_CARS + car, front - FIRST_CAR - car * CAR_PITCH);
        }
        for (const mesh of [engines, cars]) mesh.instanceMatrix.needsUpdate = true;
    };
    move(0);
    return { object: new Group().add(engines, cars), move };
}
