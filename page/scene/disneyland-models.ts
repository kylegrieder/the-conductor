import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    DodecahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import { around, type Put } from './pieces';

const GOLD = '#d9a93f';
const SIDES = [-1, 1] as const;

export function station(put: Put): void {
    const [brick, cream, slate] = ['#b4604c', '#f7edd6', '#59636f'];
    put(new BoxGeometry(2.1, 0.62, 0.7), brick, [0, 0.31, 0]);
    put(new BoxGeometry(2.2, 0.07, 0.8), cream, [0, 0.64, 0]);
    put(new BoxGeometry(0.62, 1.05, 0.76), brick, [0, 0.52, 0]);
    put(new CylinderGeometry(0.18, 0.62, 0.42, 4).rotateY(Math.PI / 4), slate, [0, 1.26, 0]);
    put(new BoxGeometry(0.26, 0.36, 0.26), cream, [0, 1.6, 0]);
    put(new ConeGeometry(0.24, 0.34, 4).rotateY(Math.PI / 4), slate, [0, 1.95, 0]);
    for (const side of SIDES) {
        const roof = new CylinderGeometry(0.16, 0.56, 0.3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.9);
        put(roof, slate, [side * 0.72, 0.82, 0]);
        put(new CylinderGeometry(0.1, 0.1, 0.03, 14).rotateX(Math.PI / 2), '#ffffff', [
            0,
            0.86,
            side * 0.39,
        ]);
        put(new BoxGeometry(1.9, 0.04, 0.3), cream, [0, 0.38, side * 0.5]);
    }
}

export function mansion(put: Put): void {
    const [white, roof, iron] = ['#f3f1e8', '#5f6d72', '#33423d'];
    put(new BoxGeometry(1.35, 1, 1.1), white, [0, 0.5, 0]);
    put(new CylinderGeometry(0.42, 0.95, 0.34, 4).rotateY(Math.PI / 4), roof, [0, 1.2, 0]);
    put(new CylinderGeometry(0.17, 0.19, 0.24, 8), white, [0, 1.46, 0]);
    put(new ConeGeometry(0.22, 0.26, 8), roof, [0, 1.71, 0]);
    for (const level of [0.5, 1]) {
        put(new BoxGeometry(1.75, 0.05, 1.5), iron, [0, level, 0]);
        put(new BoxGeometry(1.75, 0.03, 0.02), iron, [0, level + 0.13, 0.74]);
    }
    for (let i = 0; i < 6; i++) {
        const x = -0.8 + i * 0.32;
        for (const z of SIDES) {
            put(new CylinderGeometry(0.035, 0.035, 1, 7), white, [x, 0.5, z * 0.7]);
        }
        if (i < 5) {
            for (const y of [0.26, 0.76]) {
                put(new BoxGeometry(0.12, 0.3, 0.03), '#3a4d47', [x + 0.16, y, 0.56]);
            }
        }
    }
}

export function carrousel(put: Put): void {
    put(new CylinderGeometry(1.05, 1.05, 0.08, 28), '#d8b8a4', [0, 0.04, 0]);
    put(new CylinderGeometry(0.28, 0.28, 0.75, 12), '#f0d9a8', [0, 0.42, 0]);
    const stripes = 16;
    around(stripes, (angle, i) => {
        const slice = new CylinderGeometry(0.05, 1.12, 0.5, 2, 1, false, angle, 0.394);
        put(slice, i % 2 ? '#f6f2e6' : '#3f6fae', [0, 1.02, 0]);
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(new CylinderGeometry(0.015, 0.015, 0.7, 5), GOLD, [x * 0.82, 0.42, z * 0.82]);
        put(new BoxGeometry(0.07, 0.12, 0.2), '#ffffff', [x * 0.82, 0.32, z * 0.82], (horse) => {
            horse.rotation.y = angle + Math.PI / 2;
        });
    });
    put(new CylinderGeometry(1.14, 1.14, 0.1, 28, 1, true), GOLD, [0, 0.76, 0]);
    put(new ConeGeometry(0.05, 0.3, 8), GOLD, [0, 1.4, 0]);
}

// The white and gold front of "it's a small world", around its smiling clock.
export function smallworld(put: Put): void {
    const white = '#fdfdfb';
    const back = -0.35;
    const shapes = [-3.7, -3, -2.3, -1.6, -0.9, 0.9, 1.6, 2.3, 3, 3.7];
    shapes.forEach((x, i) => {
        const height = 0.85 + ((i * 7) % 5) * 0.2;
        put(new BoxGeometry(0.62, height, 0.3), white, [x, height / 2, back]);
        const tint = ['#cfe6f2', '#f6dfe6', '#f3e6b8'][i % 3] ?? white;
        put(new BoxGeometry(0.36, height * 0.5, 0.32), tint, [x, height * 0.45, back]);
        if (i % 3 === 0) put(new ConeGeometry(0.24, 0.75, 4), GOLD, [x, height + 0.37, back]);
        if (i % 3 === 1) put(new SphereGeometry(0.27, 12, 8), white, [x, height + 0.12, back]);
        if (i % 3 === 2) {
            put(new CylinderGeometry(0.03, 0.2, 0.6, 6), white, [x, height + 0.3, back]);
            put(new SphereGeometry(0.08, 8, 6), GOLD, [x, height + 0.66, back]);
        }
    });
    put(new BoxGeometry(0.95, 1.5, 0.6), white, [0, 0.75, 0]);
    put(new CylinderGeometry(0.46, 0.46, 0.12, 24).rotateX(Math.PI / 2), GOLD, [0, 1.35, 0.28]);
    put(new CylinderGeometry(0.4, 0.4, 0.14, 24).rotateX(Math.PI / 2), white, [0, 1.35, 0.3]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.1, 0.05, 0.05), '#33261c', [side * 0.14, 1.43, 0.38]);
    }
    const smile = new TorusGeometry(0.2, 0.025, 5, 14, Math.PI).rotateZ(Math.PI);
    put(smile, '#c9362b', [0, 1.32, 0.38]);
    put(new ConeGeometry(0.5, 0.75, 4).rotateY(Math.PI / 4), white, [0, 2.1, 0]);
    put(new SphereGeometry(0.1, 8, 6), GOLD, [0, 2.52, 0]);
}

export function turret(put: Put): void {
    put(new CylinderGeometry(0.2, 0.23, 1.05, 12), '#e6d3b8', [0, 0.52, 0]);
    put(new CylinderGeometry(0.26, 0.21, 0.1, 12), '#c9a98c', [0, 1.06, 0]);
    put(new ConeGeometry(0.29, 0.8, 12), '#456797', [0, 1.5, 0]);
    put(new ConeGeometry(0.02, 0.22, 5), GOLD, [0, 1.98, 0]);
}

// The petrified trees over Black Spire Outpost.
export function spire(put: Put): void {
    const rock = ['#85755f', '#97866d', '#75674f'];
    const stack = [
        [0, 0, 0.62, 0.42, 1.3],
        [0.06, 1.2, 0.42, 0.26, 1.2],
        [0.02, 2.3, 0.27, 0.03, 1.4],
        [0.5, 0, 0.36, 0.05, 1.7],
        [-0.42, 0, 0.32, 0.04, 1.3],
    ] as const;
    stack.forEach(([x, y, wide, narrow, height], i) => {
        const colour = rock[i % rock.length] ?? '#85755f';
        put(new CylinderGeometry(narrow, wide, height, 7), colour, [x, y + height / 2, x * 0.4]);
    });
    put(new DodecahedronGeometry(0.5), '#97866d', [0.2, 0.5, -0.4]);
}
