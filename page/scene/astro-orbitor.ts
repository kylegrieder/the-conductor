import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type Mesh,
    type Object3D,
} from 'three';

import type { Uniforms } from './materials';
import { around, createPieces, type Put } from './pieces';

const [SILVER, GOLD, BLUE, POST] = ['#b9bcc2', '#d39a2c', '#2e3f9a', '#8e2030'];
const ROCKETS = 12;
const SPIN = 0.35;
export const ORBITOR = { x: 6.6, z: -33.2 } as const;

// How far the whole ride has turned, and where a rocket is on its arm.
export const orbitorTurn = (seconds: number): number => -seconds * SPIN;
export const rocketAt = (i: number) => ({
    angle: (i / ROCKETS) * Math.PI * 2,
    high: 0.32 + 0.1 * Math.sin(i * 2.1),
    out: 0.7,
});

function planet(put: Put, x: number, y: number, z: number, size: number, lean = 0.4): void {
    put(new SphereGeometry(size, 12, 9), SILVER, [x, y, z]);
    const band = new TorusGeometry(size * 1.35, size * 0.16, 4, 20).rotateX(Math.PI / 2);
    put(band.scale(1, 0.5, 1), GOLD, [x, y, z], (piece) => {
        piece.rotation.z = lean;
    });
}

// Silver planets on a golden stem, with two bigger ones on posts beside the path in.
export function astro(put: Put): void {
    put(new CylinderGeometry(0.72, 0.76, 0.08, 28), '#6f7a8c', [0, 0.04, 0]);
    put(new CylinderGeometry(0.34, 0.42, 0.14, 16), POST, [0, 0.14, 0]);
    put(new CylinderGeometry(0.33, 0.17, 0.32, 14), '#8a6420', [0, 0.36, 0]);
    put(new CylinderGeometry(0.15, 0.33, 0.24, 14), '#8a6420', [0, 0.64, 0]);
    around(14, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(new BoxGeometry(0.075, 0.36, 0.03), GOLD, [x * 0.29, 0.36, z * 0.29], (blade) => {
            blade.rotation.order = 'YXZ';
            blade.rotation.set(0.42, angle, 0);
        });
        put(new BoxGeometry(0.06, 0.3, 0.03), GOLD, [x * 0.27, 0.65, z * 0.27], (blade) => {
            blade.rotation.order = 'YXZ';
            blade.rotation.set(-0.62, angle, 0);
        });
    });
    put(new CylinderGeometry(0.035, 0.07, 1.6, 8), '#7a4a2a', [0, 1.45, 0]);
    put(new SphereGeometry(0.11, 10, 8), BLUE, [0, 0.86, 0]);
    planet(put, 0, 2, 0, 0.19, 0.25);
    put(new SphereGeometry(0.1, 10, 8), '#5f6b86', [0, 1.62, 0]);
    planet(put, -0.27, 1.45, 0.05, 0.13, 0.9);
    planet(put, 0.2, 1.2, 0.16, 0.12, -0.5);
    planet(put, 0.3, 1.68, -0.08, 0.09, 0.3);
    planet(put, -0.1, 1.18, -0.24, 0.1, 0.2);
    put(new SphereGeometry(0.055, 8, 6), '#b06a3a', [-0.1, 2.33, 0]);
    put(new ConeGeometry(0.025, 0.4, 6), GOLD, [0, 2.4, 0]);
    for (const side of [-1, 1]) {
        put(new CylinderGeometry(0.025, 0.035, 0.6, 6), POST, [-0.72, 0.3, side * 0.98]);
        planet(put, -0.72, 0.76, side * 0.98, 0.18, side * 0.35);
    }
}

export interface AstroRockets {
    readonly object: Mesh;
    move(seconds: number): void;
}

export function createAstroRockets(uniforms: Uniforms): AstroRockets {
    const pieces = createPieces();
    around(ROCKETS, (angle, i) => {
        const put = pieces.group(0, 0, 1, { turn: angle, base: rocketAt(i).high });
        put(new BoxGeometry(0.02, 0.02, 0.42), '#4a2f28', [0, -0.03, 0.44]);
        const lengthways = (piece: Object3D) => {
            piece.rotation.z = Math.PI / 2;
        };
        put(new CylinderGeometry(0.045, 0.045, 0.16, 7), '#2458b0', [0, 0, 0.7], lengthways);
        put(new ConeGeometry(0.045, 0.1, 7), '#d9a636', [-0.13, 0, 0.7], lengthways);
        put(new BoxGeometry(0.05, 0.1, 0.012), '#d9a636', [0.08, 0.03, 0.7]);
    });
    const object = pieces.build(uniforms);
    // The shadows are drawn less often than the rockets move.
    object.castShadow = false;
    const move = (seconds: number) => {
        object.rotation.y = orbitorTurn(seconds);
    };
    return { object, move };
}
