import {
    BoxGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Euler,
    Group,
    Matrix4,
    Quaternion,
    TorusGeometry,
    Vector3,
    type InstancedMesh,
    type Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { instanced } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { addWheelFaces } from './wheel-faces';

// The middle of the wheel, away from where its queue starts, and its turn on the map.
export const WHEEL = { x: -29.5, y: 2.85, z: 44, turn: -0.7 } as const;

export const CABINS = 24;
export const WHEEL_RADIUS = 2.5;
const FULL_TURN = Math.PI * 2;
export const TURN_SPEED = 0.12;
const WHITE = '#f6f6f1';
const CABIN_COLOURS = ['#e8453c', '#f0a92e', '#3f8fc4', '#5aa65a', '#8a62b0', '#f2d13c'];
const SLIDER_RADIUS = 2;
const SLIDE = 0.28;
const TRACK_ANGLE = 0.5;

interface Cabin {
    readonly x: number;
    readonly y: number;
    readonly swing: number;
}

// On the real wheel 8 cabins are fixed and 16 slide along tracks as gravity takes them.
export function cabinAt(i: number, seconds: number): Cabin {
    const angle = (i / CABINS) * FULL_TURN + seconds * TURN_SPEED;
    const idle = 0.12 * Math.sin(seconds * 1.3 + i * 2.4);
    if (i % 3 === 0) {
        return {
            x: Math.cos(angle) * WHEEL_RADIUS,
            y: Math.sin(angle) * WHEEL_RADIUS,
            swing: idle,
        };
    }
    const track = { x: Math.cos(angle + TRACK_ANGLE), y: Math.sin(angle + TRACK_ANGLE) };
    const along = Math.tanh(-3 * track.y);
    const sliding = 1 - along * along;
    return {
        x: Math.cos(angle) * SLIDER_RADIUS + track.x * along * SLIDE,
        y: Math.sin(angle) * SLIDER_RADIUS + track.y * along * SLIDE,
        swing: idle + sliding * 0.35 * Math.sin(seconds * 2.2 + i),
    };
}

function createFrame(uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    for (const side of [-0.17, 0.17]) {
        put(new TorusGeometry(WHEEL_RADIUS, 0.05, 6, 72), WHITE, [0, 0, side]);
        put(new TorusGeometry(1.62, 0.03, 5, 56), WHITE, [0, 0, side]);
        put(new TorusGeometry(0.42, 0.04, 5, 28), WHITE, [0, 0, side]);
        for (let i = 0; i < CABINS; i++) {
            const angle = (i / CABINS) * FULL_TURN;
            const [x, y] = [Math.cos(angle) * 1.45, Math.sin(angle) * 1.45];
            put(new BoxGeometry(0.03, 2.1, 0.03), WHITE, [x, y, side], (spoke) => {
                spoke.rotation.z = angle - Math.PI / 2;
            });
        }
    }
    put(new CylinderGeometry(0.2, 0.2, 0.6, 16).rotateX(Math.PI / 2), WHITE, [0, 0, 0]);
    return pieces.build(uniforms);
}

function createStand(uniforms: Uniforms, addFaces: (put: Put) => void): Object3D {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    for (const depth of [-0.36, 0.36]) {
        for (const side of [-1, 1]) {
            put(new BoxGeometry(0.12, 3.2, 0.12), WHITE, [side * 0.75, -1.4, depth], (leg) => {
                leg.rotation.z = side * 0.48;
            });
        }
    }
    addFaces(put);
    return pieces.build(uniforms);
}

function createCabins(uniforms: Uniforms): InstancedMesh {
    const cabin = mergeGeometries([
        new CylinderGeometry(0.15, 0.11, 0.2, 8).translate(0, -0.2, 0),
        new ConeGeometry(0.18, 0.1, 8).translate(0, -0.05, 0),
    ]);
    return instanced(
        cabin,
        litMaterial(uniforms, { surface: 'plain' }),
        Array.from({ length: CABINS }, (_, i) => ({
            at: [0, 0, 0],
            size: [1, 1, 1],
            colour: new Color(CABIN_COLOURS[i % CABIN_COLOURS.length]),
        })),
    );
}

export interface PalARound {
    readonly object: Object3D;
    move(seconds: number): void;
}

export function createPalARound(uniforms: Uniforms, addFaces = addWheelFaces): PalARound {
    const frame = createFrame(uniforms);
    const cabins = createCabins(uniforms);
    const matrix = new Matrix4();
    const [size, turn, tilt] = [new Vector3(1, 1, 1), new Quaternion(), new Euler()];
    function move(seconds: number): void {
        frame.rotation.z = seconds * TURN_SPEED;
        uniforms.wheelTurn.value = frame.rotation.z;
        for (let i = 0; i < CABINS; i++) {
            const { x, y, swing } = cabinAt(i, seconds);
            turn.setFromEuler(tilt.set(0, 0, swing));
            cabins.setMatrixAt(i, matrix.compose(new Vector3(x, y, 0), turn, size));
        }
        cabins.instanceMatrix.needsUpdate = true;
    }
    move(0);
    return { object: new Group().add(frame, createStand(uniforms, addFaces), cabins), move };
}
