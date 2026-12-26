import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import { around, type Put } from './pieces';
import { addTimber } from './timber';

const SIDES = [-1, 1] as const;

// The Cozy Cone Motel is a row of giant traffic cones.
export function cone(put: Put): void {
    put(new BoxGeometry(0.72, 0.06, 0.72), '#e4743a', [0, 0.03, 0]);
    put(new CylinderGeometry(0.07, 0.33, 1, 20), '#f0813c', [0, 0.55, 0]);
    put(new CylinderGeometry(0.128, 0.175, 0.18, 20), '#f4eee4', [0, 0.8, 0]);
    put(new BoxGeometry(0.16, 0.26, 0.1), '#7a3a1c', [0, 0.17, 0.27]);
}

export function tirestack(put: Put): void {
    for (let i = 0; i < 12; i++) {
        const tyre = new TorusGeometry(0.17 - i * 0.004, 0.065, 7, 14).rotateX(Math.PI / 2);
        put(tyre, i % 2 ? '#2a2a2c' : '#3a3a3d', [i * 0.022, 0.07 + i * 0.12, 0]);
    }
}

export function quonset(put: Put): void {
    for (const side of SIDES) {
        const shell = new CylinderGeometry(0.46, 0.46, 1.4, 14, 1, false, -Math.PI / 2, Math.PI);
        // Lying down, with the open half in the ground.
        put(shell.rotateX(-Math.PI / 2), '#a2a9b0', [side * 0.42, 0, 0]);
        for (const rib of [-0.7, -0.35, 0, 0.35, 0.7]) {
            const hoop = new TorusGeometry(0.46, 0.014, 3, 12, Math.PI);
            put(hoop, '#7d848b', [side * 0.42, 0, rib]);
        }
        put(new BoxGeometry(0.3, 0.3, 0.05), '#4c5a42', [side * 0.42, 0.15, 0.71]);
    }
    put(new BoxGeometry(0.9, 0.16, 0.04), '#e8dfc4', [0, 0.52, 0.66]);
    addTimber(put, '#6d7a4a', [-0.5, 0.68, 0.62], [0.4, 0.76, 0.62], 0.07);
    put(new ConeGeometry(0.08, 0.16, 8).rotateZ(-Math.PI / 2), '#b8402f', [0.47, 0.766, 0.62]);
}

export function geodesic(put: Put): void {
    put(new CylinderGeometry(0.52, 0.52, 0.12, 12), '#7a5a8c', [0, 0.06, 0]);
    const dome = new SphereGeometry(0.54, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    put(dome, '#d9cfd4', [0, 0.16, 0]);
    // A few painted panes
    for (const [turn, colour] of [
        [0.5, '#9c7aa8'],
        [2.1, '#8fb87a'],
        [3.9, '#c98aa0'],
        [5.3, '#8fb87a'],
    ] as const) {
        const pane = new SphereGeometry(0.546, 1, 1, turn, 0.6, 0.85, 0.5);
        put(pane, colour, [0, 0.16, 0]);
    }
    put(new BoxGeometry(0.24, 0.32, 0.14), '#e9a23f', [0, 0.16, 0.5]);
}

export function courthouse(put: Put): void {
    const [brick, stone] = ['#9e4a38', '#e8dcc0'];
    put(new BoxGeometry(1.3, 0.85, 0.95), brick, [0, 0.42, 0]);
    put(new BoxGeometry(1.4, 0.08, 1.05), stone, [0, 0.88, 0]);
    for (let i = 0; i < 4; i++) {
        const pillar = new CylinderGeometry(0.045, 0.045, 0.62, 8);
        put(pillar, stone, [-0.3 + i * 0.2, 0.36, 0.6]);
    }
    put(new BoxGeometry(0.8, 0.1, 0.28), stone, [0, 0.7, 0.56]);
    put(
        new ConeGeometry(0.46, 0.2, 3).scale(1, 1, 0.3).rotateX(-Math.PI / 2),
        stone,
        [0, 0.84, 0.56],
    );
    put(new BoxGeometry(0.42, 0.5, 0.42), stone, [0, 1.14, 0]);
    put(
        new CylinderGeometry(0.13, 0.13, 0.03, 16).rotateX(Math.PI / 2),
        '#ffffff',
        [0, 1.18, 0.22],
    );
    put(new SphereGeometry(0.24, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#6f9a86', [0, 1.38, 0]);
    put(new CylinderGeometry(0.01, 0.02, 0.35, 5), stone, [0, 1.75, 0]);
}

// Carthay Circle: a cream Spanish theatre under a tiled tower.
export function carthay(put: Put): void {
    const [cream, tile, teal] = ['#f4e8d0', '#b4583a', '#3f8a8c'];
    put(new CylinderGeometry(1.5, 1.5, 0.85, 28), cream, [0, 0.42, 0]);
    put(new CylinderGeometry(1.35, 1.62, 0.16, 28), tile, [0, 0.92, 0]);
    put(new CylinderGeometry(1.12, 1.2, 0.35, 28), cream, [0, 1.1, 0]);
    put(new BoxGeometry(3.3, 0.6, 1.3), cream, [0, 0.3, -0.2]);
    put(new BoxGeometry(1.3, 0.7, 0.8), cream, [0, 0.35, 1.4]);
    put(new CylinderGeometry(0.2, 0.62, 0.24, 4).rotateY(Math.PI / 4), tile, [0, 0.82, 1.4]);
    put(new BoxGeometry(0.5, 0.42, 0.06), '#5a3424', [0, 0.21, 1.8]);
    put(new BoxGeometry(0.66, 1.75, 0.66), cream, [0, 2.05, 0.2]);
    put(new BoxGeometry(0.76, 0.08, 0.76), tile, [0, 2.92, 0.2]);
    put(new CylinderGeometry(0.28, 0.34, 0.42, 8), cream, [0, 3.16, 0.2]);
    put(new SphereGeometry(0.31, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), teal, [0, 3.36, 0.2]);
    put(new ConeGeometry(0.03, 0.4, 6), '#d9a93f', [0, 3.84, 0.2]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.1, 0.8, 0.02), '#3a2c28', [side * 0.15, 2.3, 0.54]);
        put(new BoxGeometry(0.02, 0.8, 0.1), '#3a2c28', [side * 0.34, 2.3, 0.2]);
    }
}

// The domed seaside pavilion at the end of Ariel's Undersea Adventure.
export function rotunda(put: Put): void {
    const [stone, dome] = ['#efe4c6', '#a9b8c8'];
    put(new CylinderGeometry(0.68, 0.72, 0.12, 16), stone, [0, 0.06, 0]);
    around(10, (angle) => {
        const at = [Math.sin(angle) * 0.56, 0.5, Math.cos(angle) * 0.56] as const;
        put(new CylinderGeometry(0.045, 0.055, 0.8, 6, 1, true), stone, at);
    });
    put(new CylinderGeometry(0.7, 0.66, 0.16, 16), stone, [0, 0.96, 0]);
    put(new SphereGeometry(0.62, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), dome, [0, 1.03, 0]);
    put(new CylinderGeometry(0.09, 0.1, 0.14, 8), stone, [0, 1.7, 0]);
    put(new ConeGeometry(0.04, 0.28, 6), '#d9a93f', [0, 1.9, 0]);
}

// Golden Zephyr: six silver rockets on cables round a red tower of open steel.
export function zephyr(put: Put): void {
    const [red, silver, drum] = ['#a8262e', '#c8ccd4', '#bfb29a'];
    put(new CylinderGeometry(0.72, 0.8, 0.3, 16), drum, [0, 0.15, 0]);
    put(new CylinderGeometry(0.74, 0.74, 0.05, 16), red, [0, 0.32, 0]);
    const reach = (y: number) => 0.2 - 0.035 * y;
    const levels = [0.35, 0.85, 1.35, 1.85, 2.35, 2.8];
    for (const [sx, sz] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
    ] as const) {
        levels.forEach((y, i) => {
            const below = levels[i - 1];
            if (below === undefined) return;
            const [a, b] = [reach(below), reach(y)];
            addTimber(put, red, [sx * a, below, sz * a], [sx * b, y, sz * b], 0.04);
            // Each corner's brace leans to the next one round
            const [nx, nz] = [sx === sz ? sx : -sx, sx === sz ? -sz : sz];
            addTimber(put, red, [sx * a, below, sz * a], [nx * b, y, nz * b], 0.022);
        });
    }
    for (const y of [1.1, 1.6, 2.1]) {
        put(new CylinderGeometry(0.1, 0.1, 0.38, 10).rotateX(Math.PI / 2), '#e8d38a', [0, y, 0]);
    }
    put(new CylinderGeometry(0.1, 0.5, 0.2, 12), '#e8a03a', [0, 0.72, 0]);
    put(new BoxGeometry(1.1, 0.05, 0.05), red, [0, 2.82, 0]);
    put(new BoxGeometry(0.05, 0.05, 1.1), red, [0, 2.82, 0]);
    for (const side of SIDES) {
        put(new BoxGeometry(1.1, 0.05, 0.05), red, [0, 2.82, side * 0.55]);
        put(new BoxGeometry(0.05, 0.05, 1.1), red, [side * 0.55, 2.82, 0]);
    }
    put(new ConeGeometry(0.08, 0.36, 6), '#e8d38a', [0, 3.02, 0]);
    around(6, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        const rocket = new SphereGeometry(0.11, 8, 6).scale(1, 1, 3);
        put(rocket, silver, [x * 1.05, 0.75, z * 1.05], (car) => {
            car.rotation.y = angle + Math.PI / 2;
        });
        addTimber(put, '#8c9199', [x * 1.05, 0.84, z * 1.05], [x * 0.5, 2.8, z * 0.5], 0.012);
    });
}

// Silly Symphony Swings, whose blue drum is painted with sky and hills.
export function swings(put: Put): void {
    put(new CylinderGeometry(0.42, 0.5, 0.16, 14), '#cdbfa4', [0, 0.08, 0]);
    put(new CylinderGeometry(0.29, 0.33, 0.45, 14), '#5c9a4a', [0, 0.38, 0]);
    put(new CylinderGeometry(0.26, 0.29, 0.75, 14), '#4a86c0', [0, 0.95, 0]);
    put(new CylinderGeometry(0.86, 0.28, 0.2, 20), '#24406e', [0, 1.4, 0]);
    put(new CylinderGeometry(0.88, 0.88, 0.05, 20), '#c23a36', [0, 1.52, 0]);
    for (let i = 0; i < 16; i++) {
        const [from, share] = [(i / 16) * Math.PI * 2, Math.PI / 8];
        const slice = new ConeGeometry(0.88, 0.24, 1, 1, true, from, share);
        put(slice, i % 2 ? '#f0e8dc' : '#c23a36', [0, 1.66, 0]);
    }
    put(new SphereGeometry(0.07, 8, 6), '#f2c94c', [0, 1.8, 0]);
    around(20, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(new BoxGeometry(0.08, 0.08, 0.06), i % 2 ? '#e8b83a' : '#c9473d', [
            x * 1.16,
            0.62,
            z * 1.16,
        ]);
        addTimber(put, '#d8d8d8', [x * 1.16, 0.66, z * 1.16], [x * 0.82, 1.5, z * 0.82], 0.008);
    });
}
