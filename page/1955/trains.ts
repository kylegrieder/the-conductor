import {
    BoxGeometry,
    CylinderGeometry,
    Group,
    Matrix4,
    Quaternion,
    SphereGeometry,
    Vector3,
    type CatmullRomCurve3,
    type Object3D,
} from 'three';

import { evenPace } from '../scene/even-pace';
import { face } from '../scene/facing';
import type { Uniforms } from '../scene/materials';
import { createPieces, type Put } from '../scene/pieces';
import { createSteam } from '../scene/steam';

const SIDES = [-1, 1] as const;
const [IRON, BRASS] = ['#1d1f21', '#d9a83c'];

const lying = (radius: number, long: number) =>
    new CylinderGeometry(radius, radius, long, 10).rotateX(Math.PI / 2);
const wheel = (radius: number) =>
    new CylinderGeometry(radius, radius, 0.02, 10).rotateZ(Math.PI / 2);
const box = (
    put: Put,
    colour: string,
    size: [number, number, number],
    at: [number, number, number],
) => put(new BoxGeometry(...size), colour, at);

// Each vehicle is drawn around its own middle, on rails at height 0, with its front to positive z.
function engine(put: Put, colour: string, boiler: string, diamond: boolean): void {
    box(put, colour, [0.13, 0.03, 0.56], [0, 0.06, -0.02]);
    put(new CylinderGeometry(0.03, 0.11, 0.08, 4).rotateY(Math.PI / 4), colour, [0, 0.045, 0.31]);
    put(lying(0.062, 0.34), boiler, [0, 0.155, 0.1]);
    put(lying(0.066, 0.03), IRON, [0, 0.155, 0.27]);
    for (const z of [0.02, 0.12]) put(lying(0.064, 0.012), BRASS, [0, 0.155, z]);
    put(new CylinderGeometry(0.02, 0.024, 0.1, 8), IRON, [0, 0.25, 0.21]);
    const flare = diamond
        ? new CylinderGeometry(0.055, 0.026, 0.06, 8)
        : new CylinderGeometry(0.036, 0.022, 0.05, 8);
    put(flare, IRON, [0, 0.32, 0.21]);
    for (const z of [0.04, 0.13]) put(new SphereGeometry(0.03, 8, 6), BRASS, [0, 0.225, z]);
    box(put, colour, [0.17, 0.16, 0.13], [0, 0.17, -0.16]);
    box(put, colour, [0.2, 0.02, 0.18], [0, 0.265, -0.16]);
    box(put, '#2b3338', [0.174, 0.05, 0.08], [0, 0.205, -0.16]);
    for (const side of SIDES) {
        for (const z of [-0.02, -0.15]) put(wheel(0.052), colour, [side * 0.075, 0.052, z]);
        for (const z of [0.12, 0.22]) put(wheel(0.03), colour, [side * 0.07, 0.03, z]);
    }
}

function wheels(put: Put, reach: number): void {
    for (const side of SIDES)
        for (const z of [-reach, reach]) put(wheel(0.03), IRON, [side * 0.07, 0.03, z]);
}

function tender(put: Put, colour: string): void {
    box(put, colour, [0.16, 0.1, 0.26], [0, 0.11, 0]);
    box(put, '#3a2a1e', [0.12, 0.04, 0.2], [0, 0.17, 0]);
    wheels(put, 0.08);
}

// A closed coach under a clerestory roof, painted yellow with red-brown lines.
function coach(put: Put): void {
    box(put, '#7a3226', [0.19, 0.03, 0.62], [0, 0.065, 0]);
    box(put, '#e2ac2c', [0.18, 0.07, 0.56], [0, 0.115, 0]);
    box(put, '#33505c', [0.172, 0.075, 0.54], [0, 0.185, 0]);
    for (let i = 0; i < 9; i++)
        box(put, '#e2ac2c', [0.182, 0.08, 0.018], [0, 0.185, -0.27 + i * 0.0675]);
    box(put, '#a8322c', [0.186, 0.016, 0.58], [0, 0.228, 0]);
    box(put, '#6d5a4c', [0.21, 0.02, 0.64], [0, 0.245, 0]);
    box(put, '#e2ac2c', [0.1, 0.03, 0.56], [0, 0.27, 0]);
    box(put, '#6d5a4c', [0.13, 0.014, 0.6], [0, 0.29, 0]);
    wheels(put, 0.22);
}

// The last coach was open at the back, under the same roof, for a view of the line behind.
function lastCoach(put: Put): void {
    box(put, '#7a3226', [0.19, 0.03, 0.62], [0, 0.065, 0]);
    box(put, '#e2ac2c', [0.18, 0.14, 0.36], [0, 0.15, 0.1]);
    box(put, '#33505c', [0.184, 0.075, 0.3], [0, 0.185, 0.1]);
    for (const side of SIDES) {
        box(put, '#e2ac2c', [0.012, 0.15, 0.012], [side * 0.08, 0.155, -0.27]);
        box(put, '#c9a24a', [0.008, 0.01, 0.2], [side * 0.085, 0.14, -0.18]);
    }
    box(put, '#c9a24a', [0.17, 0.05, 0.008], [0, 0.115, -0.28]);
    box(put, '#a8322c', [0.186, 0.016, 0.58], [0, 0.228, 0]);
    box(put, '#6d5a4c', [0.21, 0.02, 0.64], [0, 0.245, 0]);
    box(put, '#6d5a4c', [0.13, 0.03, 0.4], [0, 0.27, 0.08]);
    wheels(put, 0.22);
}

// Guests stood behind the slats of the cattle cars.
function cattleCar(put: Put): void {
    box(put, '#5a3a28', [0.19, 0.03, 0.56], [0, 0.065, 0]);
    for (const y of [0.1, 0.135, 0.17])
        for (const side of SIDES) box(put, '#8a3a2a', [0.012, 0.018, 0.54], [side * 0.088, y, 0]);
    for (let i = 0; i < 7; i++)
        for (const side of SIDES)
            box(put, '#8a3a2a', [0.014, 0.18, 0.018], [side * 0.088, 0.16, -0.26 + i * 0.0867]);
    box(put, '#6d5a4c', [0.21, 0.018, 0.58], [0, 0.255, 0]);
    wheels(put, 0.2);
}

function gondola(put: Put): void {
    box(put, '#5a3a28', [0.19, 0.03, 0.56], [0, 0.065, 0]);
    for (const side of SIDES) box(put, '#a8603a', [0.014, 0.08, 0.54], [side * 0.088, 0.12, 0]);
    for (const side of SIDES) box(put, '#a8603a', [0.18, 0.08, 0.014], [0, 0.12, side * 0.27]);
    wheels(put, 0.2);
}

function caboose(put: Put): void {
    box(put, '#5a2a20', [0.19, 0.03, 0.46], [0, 0.065, 0]);
    box(put, '#a8322c', [0.17, 0.15, 0.34], [0, 0.155, 0]);
    box(put, '#33505c', [0.174, 0.05, 0.06], [0, 0.18, 0.07]);
    box(put, '#4a3a34', [0.2, 0.018, 0.46], [0, 0.24, 0]);
    box(put, '#a8322c', [0.12, 0.06, 0.11], [0, 0.275, -0.05]);
    box(put, '#4a3a34', [0.15, 0.014, 0.15], [0, 0.31, -0.05]);
    wheels(put, 0.15);
}

const PLUM = '#7a4a8a';
function circusCage(put: Put, colour: string): void {
    box(put, '#f2ead6', [0.15, 0.03, 0.26], [0, 0.06, 0]);
    box(put, colour, [0.14, 0.13, 0.24], [0, 0.135, 0]);
    box(put, '#33302e', [0.144, 0.07, 0.18], [0, 0.14, 0]);
    for (let i = 0; i < 5; i++)
        box(put, '#e8c25a', [0.148, 0.075, 0.01], [0, 0.14, -0.08 + i * 0.04]);
    box(put, '#f2ead6', [0.16, 0.02, 0.27], [0, 0.21, 0]);
    wheels(put, 0.08);
}

interface Vehicle {
    readonly draw: (put: Put) => void;
    readonly length: number;
}
export interface Consist {
    readonly vehicles: readonly Vehicle[];
    // Its size against the railroad's, its speed, and how far round it starts, from 0 to 1.
    readonly scale: number;
    readonly speed: number;
    readonly start: number;
    readonly chimney?: { readonly y: number; readonly z: number };
}
const many = (count: number, vehicle: Vehicle) => Array.from({ length: count }, () => vehicle);

const [RED, GREEN] = ['#b3202c', '#1f5a48'];
const CHIMNEY = { y: 0.36, z: 0.21 };

// The C. K. Holliday hauled the freight cars, and the E. P. Ripley the yellow coaches.
export const PASSENGER: Consist = {
    vehicles: [
        { draw: (put) => engine(put, GREEN, '#23403a', false), length: 0.64 },
        { draw: (put) => tender(put, GREEN), length: 0.32 },
        ...many(5, { draw: coach, length: 0.68 }),
        { draw: lastCoach, length: 0.68 },
    ],
    ...{ scale: 1.1, speed: 0.42, start: 0, chimney: CHIMNEY },
};
export const FREIGHT: Consist = {
    vehicles: [
        { draw: (put) => engine(put, RED, '#26302e', true), length: 0.64 },
        { draw: (put) => tender(put, RED), length: 0.32 },
        ...many(3, { draw: cattleCar, length: 0.61 }),
        ...many(2, { draw: gondola, length: 0.61 }),
        { draw: caboose, length: 0.52 },
    ],
    ...{ scale: 1.1, speed: 0.42, start: 0, chimney: CHIMNEY },
};
export const CASEY_JR: Consist = {
    vehicles: [
        { draw: (put) => engine(put, '#c8453c', '#3f6da8', false), length: 0.62 },
        { draw: (put) => tender(put, '#3f6da8'), length: 0.3 },
        ...[PLUM, '#c8453c', '#3f8f6a', '#e0903c'].map((colour) => ({
            draw: (put: Put) => circusCage(put, colour),
            length: 0.31,
        })),
        { draw: caboose, length: 0.5 },
    ],
    ...{ scale: 0.72, speed: 0.3, start: 0.4 },
};

const [PUFFS, LASTS] = [16, 3.4];

export interface Moving {
    readonly object: Object3D;
    move(seconds: number): void;
}

// One draw call for each vehicle, which rides on the line with both its ends on the rails.
export function createTrain(
    consist: Consist,
    line: CatmullRomCurve3,
    height: number,
    uniforms: Uniforms,
): Moving {
    const { vehicles, scale, speed, start, chimney } = consist;
    const curve = evenPace(line);
    const long = curve.getLength();
    const { mesh: steam, tint } = createSteam(chimney ? PUFFS : 0, uniforms);
    let behind = 0;
    const cars = vehicles.map(({ draw, length }) => {
        const pieces = createPieces();
        draw(pieces.group(0, 0));
        const mesh = pieces.build(uniforms);
        mesh.castShadow = false;
        mesh.scale.setScalar(scale);
        const back = behind + (length * scale) / 2;
        behind += length * scale;
        return { mesh, back, half: length * scale * 0.3 };
    });
    const at = (distance: number, out: Vector3) =>
        curve.getPointAt((((distance / long) % 1) + 1) % 1, out);
    const [front, rear, spot, size] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    const [level, matrix] = [new Quaternion(), new Matrix4()];
    function move(seconds: number): void {
        const head = start * long + seconds * speed;
        for (const { mesh, back, half } of cars) {
            at(head - back + half, front);
            at(head - back - half, rear);
            mesh.position.copy(front).add(rear).multiplyScalar(0.5);
            mesh.position.y += height;
            face(mesh.quaternion, front.sub(rear).normalize());
        }
        if (!chimney) return;
        const first = cars[0]?.back ?? 0;
        for (let i = 0; i < PUFFS; i++) {
            const age = (seconds + (i * LASTS) / PUFFS) % LASTS;
            at(start * long + (seconds - age) * speed - first + chimney.z * scale, spot);
            spot.y += height + chimney.y * scale + age * 0.13;
            size.setScalar((0.022 + age * 0.03) * Math.min(1, (LASTS - age) / 1.2));
            steam.setMatrixAt(i, matrix.compose(spot, level, size));
        }
        steam.instanceMatrix.needsUpdate = true;
        tint();
    }
    move(0);
    const object = new Group().add(...cars.map(({ mesh }) => mesh));
    if (chimney) object.add(steam);
    return { object, move };
}
