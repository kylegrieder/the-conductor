import {
    BoxGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    SphereGeometry,
    TorusGeometry,
    type BufferGeometry,
} from 'three';

import { around, type Put } from './pieces';
import { addTimber } from './timber';

const SIDES = [-1, 1] as const;

// The Cozy Cone Motel is a row of giant traffic cones.
export function cone(put: Put): void {
    put(new BoxGeometry(0.72, 0.06, 0.72), '#e4743a', [0, 0.03, 0]);
    put(new CylinderGeometry(0.07, 0.33, 1, 20), '#f0813c', [0, 0.55, 0]);
    put(new CylinderGeometry(0.128, 0.175, 0.18, 20), '#f4eee4', [0, 0.8, 0]);
    put(new BoxGeometry(0.16, 0.26, 0.1), '#7a3a1c', [0, 0.17, 0.27]);
    put(new BoxGeometry(0.24, 0.02, 0.14), '#d8432a', [0, 0.31, 0.32]);
    // The aerial on its tip
    addTimber(put, '#8b9096', [0, 1.04, 0], [0, 1.26, 0], 0.012);
    for (const [y, half] of [
        [1.16, 0.08],
        [1.21, 0.055],
    ] as const)
        addTimber(put, '#8b9096', [-half, y, 0], [half, y, 0], 0.01);
}

export function tirestack(put: Put): void {
    for (let i = 0; i < 12; i++) {
        const tyre = new TorusGeometry(0.17 - i * 0.004, 0.065, 7, 14).rotateX(Math.PI / 2);
        put(tyre, i % 2 ? '#2a2a2c' : '#3a3a3d', [i * 0.022, 0.07 + i * 0.12, 0]);
    }
}

// One ribbed steel hut, with a crane's arm that holds its badge over the door.
export function quonset(put: Put): void {
    const [wide, long] = [0.54, 1];
    const shell = new CylinderGeometry(wide, wide, long, 16, 1, false, -Math.PI / 2, Math.PI);
    // Lying down, with the open half in the ground.
    put(shell.rotateX(-Math.PI / 2).scale(1, 0.95, 1), '#b7bcbc', [0, 0, 0]);
    for (let i = 0; i < 7; i++) {
        const hoop = new TorusGeometry(wide, 0.013, 3, 14, Math.PI).scale(1, 0.95, 1);
        put(hoop, '#8d9496', [0, 0, -long / 2 + (i * long) / 6]);
    }
    put(new BoxGeometry(0.24, 0.32, 0.04), '#4c5a42', [0, 0.16, 0.5]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.14, 0.12, 0.03), '#e8dfc4', [side * 0.26, 0.22, 0.5]);
        put(new BoxGeometry(0.1, 0.08, 0.034), '#4a5a60', [side * 0.26, 0.22, 0.502]);
        put(new BoxGeometry(0.12, 0.12, 0.16), '#9aa3a3', [side * 0.44, 0.34, 0]);
        put(new BoxGeometry(0.13, 0.1, 0.1), '#a8392e', [side * 0.42, 0.05, 0.56]);
    }
    const olive = '#6d7a4a';
    addTimber(put, olive, [-0.42, 0.26, 0.49], [-0.34, 0.74, 0.54], 0.06);
    addTimber(put, olive, [-0.34, 0.74, 0.54], [0.12, 0.84, 0.56], 0.055);
    addTimber(put, '#4a4a44', [0.1, 0.84, 0.56], [0.1, 0.72, 0.56], 0.012);
    put(new CylinderGeometry(0.1, 0.1, 0.03, 6).rotateX(Math.PI / 2), '#d9a93a', [0.1, 0.63, 0.56]);
    put(
        new CylinderGeometry(0.07, 0.07, 0.034, 6).rotateX(Math.PI / 2),
        '#5a6a42',
        [0.1, 0.63, 0.561],
    );
}

const TIE_DYE = ['#e0508c', '#7a4bb0', '#3f7fd0', '#f08a2c', '#e8b8d0', '#b04a9c', '#4aa88a'];
// Every pane of the dome takes a colour of its own.
function tieDyed(radius: number): BufferGeometry {
    const dome = new SphereGeometry(radius, 11, 5, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
    const { count } = dome.getAttribute('position');
    const panes = Array.from({ length: count / 3 }, (_, i) => TIE_DYE[(i * 5 + (i >> 3)) % 7]);
    const colours = panes.flatMap((pane) => {
        const colour = new Color(pane).toArray();
        return [...colour, ...colour, ...colour];
    });
    dome.setAttribute('color', new Float32BufferAttribute(colours, 3));
    dome.computeVertexNormals();
    return dome;
}

export function geodesic(put: Put): void {
    put(new CylinderGeometry(0.52, 0.52, 0.12, 12), '#7a5a8c', [0, 0.06, 0]);
    put(tieDyed(0.54), 'painted', [0, 0.14, 0]);
    put(new BoxGeometry(0.24, 0.32, 0.14), '#e9a23f', [0, 0.16, 0.5]);
    // The stall's yellow banner on its two poles
    for (const side of SIDES)
        put(new CylinderGeometry(0.012, 0.012, 0.56, 5), '#7a5236', [side * 0.28, 0.28, 0.58]);
    put(new BoxGeometry(0.56, 0.13, 0.02), '#f2cf3a', [0, 0.5, 0.58]);
    put(new BoxGeometry(0.4, 0.03, 0.026), '#7a4bb0', [0, 0.5, 0.58]);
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
    // The town's founder, an old car in bronze on a stone block
    put(new BoxGeometry(0.28, 0.13, 0.12), '#8d8478', [0, 0.065, 0.67]);
    const bronze = '#4a4038';
    put(new BoxGeometry(0.24, 0.05, 0.07), bronze, [0, 0.175, 0.67]);
    put(new BoxGeometry(0.1, 0.06, 0.064), bronze, [-0.05, 0.225, 0.67]);
    for (const x of [-0.08, 0.08])
        put(new CylinderGeometry(0.028, 0.028, 0.09, 8).rotateX(Math.PI / 2), '#38302a', [
            x,
            0.155,
            0.67,
        ]);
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

// The round platform that guests board from, and the low sunburst canopy in the middle of it.
function zephyrDeck(put: Put): void {
    put(new CylinderGeometry(0.8, 0.8, 0.16, 24), '#c9b497', [0, 0.08, 0]);
    put(new CylinderGeometry(0.76, 0.76, 0.02, 24), '#c49c88', [0, 0.17, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.72, 0.2, Math.cos(angle) * 0.72] as const;
        put(new BoxGeometry(0.3, 0.05, 0.05), '#8e3038', at, (bench) => {
            bench.rotation.y = angle;
        });
    });
    const slice = Math.PI / 8;
    const rays = ['#f0c84e', '#f3e3a4', '#f0c84e', '#8fc0c8'] as const;
    for (let i = 0; i < 16; i++) {
        const ray = new CylinderGeometry(0.2, 0.58, 0.1, 1, 1, true, (i - 1.5) * slice, slice);
        put(ray, rays[i % 4] ?? rays[0], [0, 0.47, 0]);
    }
    put(new ConeGeometry(0.22, 0.08, 12), '#b85060', [0, 0.55, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.5, 0.29, Math.cos(angle) * 0.5] as const;
        put(new CylinderGeometry(0.015, 0.015, 0.26, 4, 1, true), '#d9a83c', at);
    });
}

// Golden Zephyr's red tower of open steel, which its rockets fly round.
export function zephyr(put: Put): void {
    const red = '#a8262e';
    zephyrDeck(put);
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
}

// The trunk of the Silly Symphony Swings, painted with sky and hills.
export function swings(put: Put): void {
    put(new CylinderGeometry(0.42, 0.5, 0.16, 14), '#cdbfa4', [0, 0.08, 0]);
    put(new CylinderGeometry(0.29, 0.33, 0.45, 14), '#5c9a4a', [0, 0.38, 0]);
    put(new CylinderGeometry(0.28, 0.29, 0.7, 14), '#4a86c0', [0, 0.95, 0]);
}
