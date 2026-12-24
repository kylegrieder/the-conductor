import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    type Mesh,
} from 'three';

import type { PropKind, ResortMap } from '../map/types';
import * as california from './california-models';
import { HEIGHT_SCALE } from './building-mesh';
import type { Uniforms } from './materials';
import * as disneyland from './disneyland-models';
import { createPieces, type Put } from './pieces';

const HULL = '#b8b8b0';
const PANEL = '#8c8c86';
const DARK = '#2c3036';
const ENGINE = '#9adcff';
const SIDES = [-1, 1] as const;

// Every model faces along +z, and is as long in tens of metres as the real one.
function falcon(put: Put): void {
    const y = 0.42;
    put(new CylinderGeometry(0.55, 1.25, 0.17, 32), HULL, [0, y + 0.13, 0]);
    put(new CylinderGeometry(1.25, 1.25, 0.09, 32), PANEL, [0, y, 0]);
    put(new CylinderGeometry(1.25, 0.6, 0.15, 32), HULL, [0, y - 0.12, 0]);
    put(new CylinderGeometry(0.2, 0.24, 0.1, 12), PANEL, [0, y + 0.25, 0]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.42, 0.15, 1.1), HULL, [side * 0.33, y, 1.3]);
        put(new BoxGeometry(0.2, 0.17, 0.35), PANEL, [side * 0.42, y, 1.65]);
        put(new CylinderGeometry(0.17, 0.17, 0.03, 10), '#7d5a4a', [side * 0.6, y + 0.15, -0.45]);
        put(new CylinderGeometry(0.05, 0.08, 0.36, 6), DARK, [side * 0.55, 0.18, 0.5]);
    }
    put(new CylinderGeometry(0.05, 0.08, 0.36, 6), DARK, [0, 0.18, -0.6]);
    put(new BoxGeometry(1.5, 0.07, 0.12), ENGINE, [0, y, -1.13]);
    put(new CylinderGeometry(0.13, 0.13, 0.75, 10).rotateZ(Math.PI / 2), HULL, [-1, y, 0.62]);
    put(new CylinderGeometry(0.15, 0.15, 0.25, 12).rotateX(Math.PI / 2), HULL, [-1.3, y, 0.7]);
    put(new CylinderGeometry(0.07, 0.15, 0.2, 12).rotateX(Math.PI / 2), DARK, [-1.3, y, 0.92]);
    put(new CylinderGeometry(0.24, 0.1, 0.06, 16), HULL, [0.55, y + 0.33, 0.6], (dish) => {
        dish.rotation.x = 0.7;
    });
}

function xwing(put: Put): void {
    const y = 0.32;
    put(new CylinderGeometry(0.03, 0.1, 0.8, 6).rotateX(Math.PI / 2), '#dcdcd4', [0, y, 0.35]);
    put(new BoxGeometry(0.19, 0.17, 0.5), '#dcdcd4', [0, y, -0.28]);
    put(new BoxGeometry(0.1, 0.08, 0.2), DARK, [0, y + 0.1, -0.08]);
    put(new BoxGeometry(0.06, 0.32, 0.06), DARK, [0, 0.16, -0.1]);
    for (const side of SIDES) {
        for (const lift of SIDES) {
            const tilt = side * lift * 0.24;
            const wing = [side * 0.32, y + lift * 0.09, -0.35] as const;
            put(new BoxGeometry(0.5, 0.025, 0.24), '#d2d2ca', wing, (piece) => {
                piece.rotation.z = tilt;
            });
            const mark = [side * 0.42, y + lift * 0.115 + 0.015, -0.35] as const;
            put(new BoxGeometry(0.1, 0.02, 0.245), '#b5382e', mark, (piece) => {
                piece.rotation.z = tilt;
            });
            const engine = new CylinderGeometry(0.05, 0.05, 0.36, 8).rotateX(Math.PI / 2);
            put(engine, PANEL, [side * 0.15, y + lift * 0.1, -0.42]);
            const gun = new CylinderGeometry(0.012, 0.018, 0.6, 5).rotateX(Math.PI / 2);
            put(gun, PANEL, [side * 0.56, y + lift * 0.15, -0.1]);
        }
    }
}

function tie(put: Put): void {
    const y = 0.56;
    put(new CylinderGeometry(0.55, 0.62, 0.08, 6), PANEL, [0, 0.04, 0]);
    put(new BoxGeometry(0.1, 0.4, 0.1), DARK, [0, 0.24, 0]);
    put(new SphereGeometry(0.2, 14, 10), HULL, [0, y, 0]);
    put(new CylinderGeometry(0.1, 0.1, 0.04, 8).rotateX(Math.PI / 2), DARK, [0, y, 0.19]);
    put(new BoxGeometry(0.8, 0.08, 0.1), HULL, [0, y, 0]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.03, 0.62, 0.7), DARK, [side * 0.42, y, 0.04]);
        put(new BoxGeometry(0.04, 0.05, 0.86), HULL, [side * 0.42, y, 0.1]);
        put(new BoxGeometry(0.04, 0.68, 0.05), HULL, [side * 0.42, y, 0.04]);
    }
}

function quinjet(put: Put): void {
    put(new CylinderGeometry(0.05, 0.17, 0.9, 6).rotateX(Math.PI / 2), '#4d565f', [0, 0.18, 0.05]);
    put(new BoxGeometry(0.12, 0.06, 0.24), DARK, [0, 0.27, 0.25]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.5, 0.03, 0.28), '#5d6871', [side * 0.32, 0.2, -0.22], (wing) => {
            wing.rotation.y = side * 0.45;
        });
        put(new BoxGeometry(0.03, 0.24, 0.18), '#5d6871', [side * 0.14, 0.3, -0.42]);
        put(new BoxGeometry(0.05, 0.12, 0.3), DARK, [side * 0.12, 0.06, 0]);
    }
}

function plane(put: Put): void {
    put(new CylinderGeometry(0.07, 0.03, 0.8, 8).rotateX(Math.PI / 2), '#f0c23a', [0, 0.2, 0]);
    put(new BoxGeometry(1, 0.025, 0.17), '#f0c23a', [0, 0.23, 0.14]);
    put(new BoxGeometry(0.34, 0.02, 0.1), '#c23b2e', [0, 0.22, -0.36]);
    put(new BoxGeometry(0.02, 0.15, 0.1), '#c23b2e', [0, 0.28, -0.36]);
    put(new CylinderGeometry(0.13, 0.13, 0.01, 12).rotateX(Math.PI / 2), PANEL, [0, 0.2, 0.42]);
    put(new BoxGeometry(0.16, 0.18, 0.08), DARK, [0, 0.09, 0.16]);
}

function rocket(put: Put): void {
    put(new CylinderGeometry(0.13, 0.17, 1, 14), '#f4f4ee', [0, 0.65, 0]);
    put(new CylinderGeometry(0.155, 0.16, 0.14, 14), '#c8352b', [0, 0.72, 0]);
    put(new ConeGeometry(0.13, 0.42, 14), '#c8352b', [0, 1.36, 0]);
    put(new CylinderGeometry(0.1, 0.15, 0.15, 12), DARK, [0, 0.08, 0]);
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const at = [Math.sin(angle) * 0.22, 0.24, Math.cos(angle) * 0.22] as const;
        put(new BoxGeometry(0.03, 0.45, 0.2), '#c8352b', at, (fin) => {
            fin.rotation.y = angle;
        });
    }
}

function boat(put: Put): void {
    put(new BoxGeometry(0.42, 0.2, 0.6), '#3f6fa0', [0, 0.12, -0.12]);
    put(new CylinderGeometry(0.21, 0.17, 0.2, 4).scale(1, 1, 2), '#3f6fa0', [0, 0.12, 0.18]);
    put(new BoxGeometry(0.44, 0.04, 0.64), '#f2efe4', [0, 0.23, -0.12]);
    put(new BoxGeometry(0.28, 0.22, 0.28), '#f2efe4', [0, 0.35, -0.16]);
    put(new BoxGeometry(0.34, 0.04, 0.34), '#c23b2e', [0, 0.48, -0.16]);
    put(new CylinderGeometry(0.05, 0.05, 0.2, 8), '#e9b93a', [0, 0.58, -0.2]);
    put(new CylinderGeometry(0.012, 0.015, 0.6, 5), '#6b4a30', [0, 0.52, 0.14]);
}

function observatron(put: Put): void {
    put(new CylinderGeometry(0.7, 0.95, 0.5, 18), '#8f7a4c', [0, 0.25, 0]);
    put(new CylinderGeometry(0.16, 0.3, 1.2, 12), '#b8954a', [0, 1, 0]);
    put(new SphereGeometry(0.22, 14, 10), '#d6b25c', [0, 1.7, 0]);
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(new BoxGeometry(0.05, 0.05, 0.75), '#b8954a', [x * 0.45, 1.35, z * 0.45], (arm) => {
            arm.rotation.order = 'YXZ';
            arm.rotation.set(-0.5, angle, 0);
        });
        put(new SphereGeometry(0.11, 10, 8), '#5b88a8', [x * 0.8, 1.55, z * 0.8]);
    }
}

function watertower(put: Put): void {
    for (const x of SIDES) {
        for (const z of SIDES) {
            put(new BoxGeometry(0.04, 1.5, 0.04), PANEL, [x * 0.18, 0.75, z * 0.18]);
        }
    }
    put(new CylinderGeometry(0.29, 0.29, 0.5, 16), '#e4dcc8', [0, 1.7, 0]);
    put(new ConeGeometry(0.33, 0.24, 16), '#a8483a', [0, 2.07, 0]);
}

function greattree(put: Put): void {
    put(new CylinderGeometry(0.16, 0.42, 1.6, 9), '#7a5b40', [0, 0.8, 0]);
    const leaves = [
        [0, 2.3, 0, 0.75],
        [0.7, 1.9, 0.2, 0.55],
        [-0.6, 1.95, 0.35, 0.55],
        [0.1, 1.85, -0.7, 0.55],
        [-0.35, 1.8, -0.45, 0.45],
        [0.3, 1.8, 0.7, 0.45],
    ] as const;
    leaves.forEach(([x, y, z, radius], i) => {
        const green = i % 2 ? '#4f8a35' : '#5f9a3c';
        put(new IcosahedronGeometry(radius, 1), green, [x, y, z]);
    });
}

const MODELS: Readonly<Record<PropKind, (put: Put) => void>> = {
    falcon,
    xwing,
    tie,
    quinjet,
    plane,
    rocket,
    boat,
    observatron,
    watertower,
    greattree,
    ...california,
    ...disneyland,
};

export function createProps(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces();
    for (const { kind, x, z, turn, base } of map.props) {
        MODELS[kind](pieces.group(x, z, 1, { turn, base: base * HEIGHT_SCALE }));
    }
    return pieces.build(uniforms);
}
