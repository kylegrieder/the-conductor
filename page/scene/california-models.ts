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

// The brick fire station that doubles as the town hall, with a round window under an arched gable.
export function courthouse(put: Put): void {
    const [brick, stone, door] = ['#8f4a3c', '#e6dcc4', '#d9d6c6'];
    const disc = (radius: number, thick: number) =>
        new CylinderGeometry(radius, radius, thick, 20).rotateX(Math.PI / 2);
    put(new BoxGeometry(1.46, 0.86, 1), brick, [0, 0.43, -0.05]);
    put(new BoxGeometry(0.62, 0.98, 0.24), brick, [0, 0.49, 0.38]);
    put(disc(0.31, 0.2).scale(1, 0.62, 1), brick, [0, 0.98, 0.39]);
    put(disc(0.345, 0.16).scale(1, 0.64, 1), stone, [0, 0.98, 0.385]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.46, 0.07, 1.08), stone, [side * 0.53, 0.88, -0.04]);
        put(new BoxGeometry(0.42, 0.05, 0.02), stone, [side * 0.52, 0.42, 0.455]);
        put(new BoxGeometry(0.3, 0.3, 0.02), stone, [side * 0.52, 0.17, 0.455]);
        put(new BoxGeometry(0.25, 0.27, 0.02), door, [side * 0.52, 0.15, 0.462]);
        put(new BoxGeometry(0.2, 0.035, 0.02), '#33383c', [side * 0.52, 0.2, 0.466]);
        for (const x of [-0.065, 0.065])
            put(new BoxGeometry(0.09, 0.2, 0.02), '#b9cdd6', [side * 0.52 + x, 0.59, 0.455]);
        put(new SphereGeometry(0.03, 7, 5), '#fbf6e6', [side * 0.36, 0.4, 0.5]);
    }
    put(new BoxGeometry(0.52, 0.34, 0.02), stone, [0, 0.19, 0.503]);
    put(new BoxGeometry(0.44, 0.29, 0.02), door, [0, 0.16, 0.51]);
    put(new BoxGeometry(0.38, 0.04, 0.02), '#33383c', [0, 0.22, 0.514]);
    put(new BoxGeometry(0.56, 0.08, 0.05), stone, [0, 0.42, 0.51]);
    put(disc(0.185, 0.02), stone, [0, 0.82, 0.502]);
    put(disc(0.155, 0.02), '#b9cdd6', [0, 0.82, 0.508]);
    for (const wide of [true, false])
        put(
            new BoxGeometry(wide ? 0.31 : 0.014, wide ? 0.014 : 0.31, 0.02),
            stone,
            [0, 0.82, 0.512],
        );
    // The town's founder, a radiator cap on a stone block
    put(new BoxGeometry(0.12, 0.13, 0.1), '#8d8478', [0, 0.065, 0.67]);
    put(new BoxGeometry(0.08, 0.13, 0.05), '#4a4038', [0, 0.19, 0.67]);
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

// Golden Zephyr's red tower of open steel, which its rockets fly round.
export function zephyr(put: Put): void {
    const [red, drum] = ['#a8262e', '#bfb29a'];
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
}

// The trunk of the Silly Symphony Swings, painted with sky and hills.
export function swings(put: Put): void {
    put(new CylinderGeometry(0.42, 0.5, 0.16, 14), '#cdbfa4', [0, 0.08, 0]);
    put(new CylinderGeometry(0.29, 0.33, 0.45, 14), '#5c9a4a', [0, 0.38, 0]);
    put(new CylinderGeometry(0.28, 0.29, 0.7, 14), '#4a86c0', [0, 0.95, 0]);
}
