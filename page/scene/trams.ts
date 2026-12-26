import {
    BoxGeometry,
    Group,
    InstancedMesh,
    Matrix4,
    Quaternion,
    Vector3,
    type Mesh,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import { addBox } from './boxes';
import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';
import { TRAM, tramLine, tramParts } from './tram-line';

const [CREAM, TEAL, DARK, SEAT] = ['#f0ede2', '#2f7f86', '#2b2f33', '#4d6a70'];
const CLOTHES = ['#c65b4a', '#e2c04f', '#5a86b8', '#efece4', '#74915a'] as const;

function tractor(put: Put): void {
    addBox(put, DARK, [-0.1, 0.1], [0.01, 0.06], [-0.26, 0.26]);
    addBox(put, CREAM, [-0.115, 0.115], [0.05, 0.15], [-0.3, 0.3]);
    addBox(put, TEAL, [-0.118, 0.118], [0.09, 0.115], [-0.303, 0.303]);
    addBox(put, DARK, [-0.1, 0.1], [0.15, 0.24], [-0.08, 0.17]);
    addBox(put, CREAM, [-0.11, 0.11], [0.24, 0.265], [-0.11, 0.19]);
    addBox(put, CREAM, [-0.1, 0.1], [0.15, 0.19], [-0.28, -0.08]);
    addBox(put, '#e8a13a', [-0.05, 0.05], [0.265, 0.285], [0.02, 0.05]);
}

// An open car: rows of benches between low ends, under a flat roof on thin posts.
function car(put: Put): void {
    addBox(put, DARK, [-0.09, 0.09], [0.01, 0.05], [-0.3, 0.3]);
    addBox(put, CREAM, [-0.118, 0.118], [0.045, 0.075], [-0.355, 0.355]);
    for (const end of [-0.345, 0.345]) {
        addBox(put, CREAM, [-0.118, 0.118], [0.075, 0.16], [end - 0.01, end + 0.01]);
    }
    for (let row = 0; row < 5; row++) {
        const z = -0.27 + row * 0.13;
        addBox(put, SEAT, [-0.108, 0.108], [0.075, 0.115], [z - 0.025, z + 0.025]);
        addBox(put, CREAM, [-0.112, 0.112], [0.115, 0.165], [z - 0.031, z - 0.02]);
        for (const x of [-0.07, 0.01, 0.075]) {
            const colour = CLOTHES[(row * 2 + Math.round(x * 50) + 9) % CLOTHES.length] ?? CREAM;
            if ((row + Math.round(x * 100)) % 3 === 0) continue;
            put(new BoxGeometry(0.036, 0.075, 0.03), colour, [x, 0.15, z + 0.008]);
            put(new BoxGeometry(0.022, 0.026, 0.022), '#b98a68', [x, 0.2, z + 0.008]);
        }
    }
    for (const x of [-0.112, 0.112]) {
        for (const z of [-0.34, 0, 0.34]) {
            addBox(put, CREAM, [x - 0.005, x + 0.005], [0.07, 0.3], [z - 0.005, z + 0.005]);
        }
    }
    addBox(put, CREAM, [-0.135, 0.135], [0.3, 0.318], [-0.375, 0.375]);
    addBox(put, TEAL, [-0.138, 0.138], [0.293, 0.303], [-0.378, 0.378]);
}

function fleet(draw: (put: Put) => void, count: number, name: string, uniforms: Uniforms) {
    const pieces = createPieces();
    draw(pieces.group(0, 0));
    const { geometry, material }: Mesh = pieces.build(uniforms);
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    return mesh;
}

const FORWARD = new Vector3(0, 0, 1);
// The top of the road they run on.
const ROAD = 0.02;

export interface Trams {
    readonly object: Object3D;
    move(seconds: number): void;
}

export function createTrams(map: ResortMap, uniforms: Uniforms): Trams {
    const line = tramLine(map);
    const tractors = fleet(tractor, TRAM.fleet, 'tractors', uniforms);
    const cars = fleet(car, TRAM.fleet * TRAM.cars, 'tram cars', uniforms);
    const [at, ahead, whole] = [new Vector3(), new Vector3(), new Vector3(1, 1, 1)];
    const [rotation, matrix] = [new Quaternion(), new Matrix4()];
    function move(seconds: number): void {
        for (let tram = 0; tram < TRAM.fleet; tram++) {
            tramParts(line, tram, seconds).forEach((along, part) => {
                line.curve.getPointAt(along / line.length, at);
                line.curve.getTangentAt(along / line.length, ahead);
                rotation.setFromUnitVectors(FORWARD, ahead);
                matrix.compose(at.setY(ROAD), rotation, whole);
                if (part) cars.setMatrixAt(tram * TRAM.cars + part - 1, matrix);
                else tractors.setMatrixAt(tram, matrix);
            });
        }
        tractors.instanceMatrix.needsUpdate = cars.instanceMatrix.needsUpdate = true;
    }
    move(0);
    return { object: new Group().add(tractors, cars), move };
}
