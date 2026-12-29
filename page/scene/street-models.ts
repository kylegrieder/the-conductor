import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Vec3 } from './astronomy';
import type { Put } from './pieces';
import type { StreetVehicle } from './street-route';

const [BRASS, TYRE, NAVY, SKIN] = ['#c8a24a', '#1b1b1d', '#1f2a44', '#c99a7a'];
const [GREEN, CREAM, RED] = ['#15514a', '#f0e6b0', '#c1121f'];
const [CAR_GREEN, FASCIA, GOLD, WOOD] = ['#1f5a3a', '#b22222', '#e8b72c', '#a8662a'];
const SHIRTS = ['#4f86c6', '#d9534f', '#f0f0ea', '#58a066', '#e0a13a', '#8a6bb0'] as const;

// A block, by its width, height and length and by where its middle is, with the front ahead.
const block = (put: Put, colour: string, size: Vec3, at: Vec3) =>
    put(new BoxGeometry(...size), colour, at);

const both = (draw: (side: 1 | -1) => void) => {
    draw(1);
    draw(-1);
};

function addWheels(put: Put, colour: string, out: number, radius: number, axles: number[]): void {
    for (const z of axles)
        both((side) => {
            const turn = (piece: { rotation: { z: number } }) => {
                piece.rotation.z = Math.PI / 2;
            };
            put(
                new CylinderGeometry(radius, radius, 0.024, 12),
                TYRE,
                [side * out, radius, z],
                turn,
            );
            const hub: Vec3 = [side * (out + 0.004), radius, z];
            put(new CylinderGeometry(radius * 0.66, radius * 0.66, 0.024, 10), colour, hub, turn);
        });
}

// Someone sitting, or standing if they are taller, by where their seat is.
function addRider(put: Put, shirt: string, [x, y, z]: Vec3, tall = 0.065, cap?: string): void {
    put(new CylinderGeometry(0.016, 0.022, tall, 6), shirt, [x, y + tall / 2, z]);
    put(new SphereGeometry(0.016, 6, 5), SKIN, [x, y + tall + 0.014, z]);
    if (cap) put(new CylinderGeometry(0.018, 0.016, 0.012, 7), cap, [x, y + tall + 0.028, z]);
}

function addHeadlamps(put: Put, out: number, y: number, z: number): void {
    both((side) => {
        const lamp = new CylinderGeometry(0.019, 0.015, 0.03, 8).rotateX(Math.PI / 2);
        put(lamp, BRASS, [side * out, y, z]);
    });
}

// The bonnet, its brass radiator and the arches over the front wheels.
function addNose(put: Put, colour: string, wide: number, long: number, front: number): void {
    block(put, colour, [wide, 0.085, long], [0, 0.125, front - long / 2]);
    block(put, colour, [wide * 0.7, 0.02, long], [0, 0.175, front - long / 2]);
    block(put, BRASS, [wide * 0.96, 0.1, 0.014], [0, 0.125, front]);
    block(put, '#2c2a26', [wide * 0.72, 0.074, 0.006], [0, 0.122, front + 0.007]);
}

function addOmnibus(put: Put): void {
    addWheels(put, '#c0261e', 0.092, 0.056, [0.2, -0.19]);
    addNose(put, GREEN, 0.1, 0.13, 0.315);
    addHeadlamps(put, 0.066, 0.115, 0.33);
    block(put, GREEN, [0.2, 0.024, 0.62], [0, 0.06, -0.01]);
    block(put, GREEN, [0.212, 0.1, 0.38], [0, 0.12, -0.12]);
    block(put, CREAM, [0.218, 0.022, 0.38], [0, 0.18, -0.12]);
    block(put, '#7e1f26', [0.17, 0.05, 0.035], [0, 0.145, 0.115]);
    block(put, '#7e1f26', [0.17, 0.07, 0.014], [0, 0.18, 0.09]);
    addRider(put, '#f4f2ea', [0.045, 0.15, 0.115], 0.07, NAVY);
    for (const z of [0.06, -0.03, -0.12, -0.21, -0.3])
        both((side) => block(put, GREEN, [0.012, 0.13, 0.014], [side * 0.1, 0.25, z]));
    block(put, '#6a4a32', [0.17, 0.05, 0.3], [0, 0.19, -0.14]);
    [-0.02, -0.12, -0.22].forEach((z, i) =>
        both((side) =>
            addRider(put, SHIRTS[(i * 2 + (side + 1) / 2) % 6] ?? NAVY, [side * 0.05, 0.2, z]),
        ),
    );
    both((side) => block(put, BRASS, [0.008, 0.16, 0.008], [side * 0.09, 0.24, 0.175]));
    block(put, CREAM, [0.222, 0.05, 0.53], [0, 0.338, -0.07]);
    block(put, '#8b5e3a', [0.2, 0.01, 0.51], [0, 0.366, -0.07]);
    both((side) => {
        block(put, GREEN, [0.008, 0.055, 0.52], [side * 0.106, 0.392, -0.07]);
        block(put, BRASS, [0.008, 0.008, 0.52], [side * 0.106, 0.45, -0.07]);
        for (const z of [0.185, 0.055, -0.07, -0.195, -0.325])
            block(put, GREEN, [0.007, 0.2, 0.007], [side * 0.106, 0.465, z]);
        block(put, WOOD, [0.02, 0.05, 0.42], [side * 0.012, 0.4, -0.08]);
        [0.1, 0, -0.1, -0.2].forEach((z, i) =>
            addRider(put, SHIRTS[(i + (side + 1)) % 6] ?? NAVY, [side * 0.052, 0.385, z]),
        );
    });
    both((side) => block(put, GREEN, [0.2, 0.055, 0.008], [0, 0.392, side * 0.26 - 0.07]));
    block(put, '#e6eadb', [0.236, 0.012, 0.56], [0, 0.572, -0.07]);
    // The striped edge of the canopy
    for (let i = 0; i < 14; i++) {
        const colour = i % 2 ? '#e6eadb' : '#2c7a68';
        both((side) =>
            block(put, colour, [0.006, 0.028, 0.04], [side * 0.117, 0.556, 0.19 - i * 0.04]),
        );
    }
    // The stair curls up at the back
    for (let i = 0; i < 6; i++)
        block(
            put,
            GREEN,
            [0.07, 0.01, 0.03],
            [0.06 - i * 0.016, 0.09 + i * 0.045, -0.335 + i * 0.006],
        );
}

// The park has a red one and a yellow one, and the red one came first.
function addJitney(put: Put): void {
    addWheels(put, RED, 0.072, 0.05, [0.135, -0.13]);
    addNose(put, RED, 0.085, 0.085, 0.205);
    addHeadlamps(put, 0.056, 0.13, 0.2);
    block(put, RED, [0.15, 0.03, 0.36], [0, 0.07, -0.02]);
    block(put, RED, [0.15, 0.06, 0.2], [0, 0.11, -0.1]);
    both((side) => block(put, RED, [0.012, 0.045, 0.21], [side * 0.078, 0.19, -0.1]));
    both((side) => block(put, TYRE, [0.03, 0.008, 0.2], [side * 0.082, 0.055, 0]));
    for (const z of [0.045, -0.06, -0.16]) {
        block(put, '#1d1a1c', [0.14, 0.035, 0.05], [0, 0.15, z]);
        block(put, '#1d1a1c', [0.14, 0.06, 0.014], [0, 0.19, z - 0.03]);
    }
    addRider(put, '#f4f2ea', [0.035, 0.165, 0.05], 0.065, NAVY);
    [-0.055, -0.155].forEach((z, i) =>
        both((side) =>
            addRider(put, SHIRTS[(i * 2 + (side + 1) / 2 + 1) % 6] ?? NAVY, [
                side * 0.036,
                0.165,
                z,
            ]),
        ),
    );
    both((side) => {
        for (const z of [0.105, -0.05, -0.19])
            block(put, '#2a2620', [0.006, 0.19, 0.006], [side * 0.072, 0.245, z]);
    });
    block(put, BRASS, [0.13, 0.008, 0.006], [0, 0.265, 0.106]);
    block(put, '#1a1a1c', [0.168, 0.012, 0.34], [0, 0.345, -0.04]);
    both((side) => block(put, '#2b2a2c', [0.005, 0.02, 0.34], [side * 0.082, 0.334, -0.04]));
}

function addEngine(put: Put): void {
    addWheels(put, RED, 0.078, 0.054, [0.17, -0.125]);
    addNose(put, RED, 0.09, 0.1, 0.25);
    addHeadlamps(put, 0.062, 0.13, 0.245);
    block(put, RED, [0.155, 0.032, 0.45], [0, 0.075, -0.02]);
    block(put, RED, [0.16, 0.06, 0.26], [0, 0.12, -0.12]);
    block(put, '#c08a45', [0.1, 0.06, 0.01], [0, 0.18, 0.145]);
    put(new CylinderGeometry(0.02, 0.02, 0.03, 8).rotateX(Math.PI / 2), BRASS, [0, 0.215, 0.155]);
    block(put, '#16161a', [0.12, 0.04, 0.05], [0, 0.16, 0.05]);
    block(put, '#16161a', [0.12, 0.07, 0.014], [0, 0.205, 0.022]);
    addRider(put, '#d8362f', [0.03, 0.175, 0.055], 0.065, NAVY);
    both((side) => {
        block(put, RED, [0.01, 0.035, 0.25], [side * 0.08, 0.2, -0.125]);
        block(put, BRASS, [0.008, 0.007, 0.25], [side * 0.08, 0.223, -0.125]);
        const hose = new CylinderGeometry(0.011, 0.011, 0.28, 6).rotateX(Math.PI / 2);
        put(hose, '#16161a', [side * 0.09, 0.16, -0.11]);
        block(put, '#c08a45', [0.025, 0.035, 0.07], [side * 0.082, 0.095, 0.02]);
        block(put, BRASS, [0.007, 0.13, 0.007], [side * 0.07, 0.16, -0.255]);
        [-0.05, -0.12, -0.19].forEach((z, i) =>
            addRider(put, SHIRTS[(i * 2 + side + 1) % 6] ?? NAVY, [side * 0.04, 0.16, z]),
        );
    });
    block(put, '#b9b4a8', [0.15, 0.012, 0.05], [0, 0.065, -0.255]);
    block(put, BRASS, [0.147, 0.007, 0.007], [0, 0.225, -0.255]);
    put(new ConeGeometry(0.016, 0.026, 8), BRASS, [0.05, 0.245, -0.235]);
}

// The car alone, whose horse walks ahead of it.
function addStreetcar(put: Put): void {
    block(put, '#2a2420', [0.12, 0.03, 0.34], [0, 0.03, 0]);
    block(put, WOOD, [0.2, 0.018, 0.56], [0, 0.06, 0]);
    block(put, CAR_GREEN, [0.17, 0.035, 0.56], [0, 0.08, 0]);
    both((end) => {
        block(put, CAR_GREEN, [0.17, 0.1, 0.012], [0, 0.135, end * 0.29]);
        block(put, FASCIA, [0.175, 0.01, 0.014], [0, 0.19, end * 0.29]);
        block(put, GOLD, [0.09, 0.028, 0.004], [0, 0.14, end * 0.298]);
    });
    for (let row = 0; row < 6; row++) {
        const z = 0.17 - row * 0.077;
        block(put, WOOD, [0.16, 0.012, 0.04], [0, 0.135, z]);
        block(put, WOOD, [0.16, 0.06, 0.008], [0, 0.17, z - 0.02]);
        both((side) => {
            block(put, CAR_GREEN, [0.008, 0.25, 0.008], [side * 0.084, 0.22, z + 0.03]);
            block(put, GOLD, [0.011, 0.02, 0.011], [side * 0.084, 0.325, z + 0.03]);
            if ((row + side) % 3) {
                const shirt = SHIRTS[(row * 2 + side + 1) % 6] ?? NAVY;
                addRider(put, shirt, [side * 0.045, 0.14, z + 0.005]);
            }
        });
    }
    both((side) =>
        both((end) =>
            block(put, CAR_GREEN, [0.008, 0.25, 0.008], [side * 0.084, 0.22, end * 0.28]),
        ),
    );
    addRider(put, '#f4f2ea', [0, 0.1, 0.25], 0.13, NAVY);
    block(put, FASCIA, [0.2, 0.022, 0.64], [0, 0.355, 0]);
    block(put, GOLD, [0.203, 0.006, 0.643], [0, 0.352, 0]);
    block(put, '#4a4a44', [0.19, 0.012, 0.62], [0, 0.371, 0]);
    block(put, '#b9c2b0', [0.1, 0.035, 0.42], [0, 0.39, 0]);
    block(put, CAR_GREEN, [0.115, 0.012, 0.45], [0, 0.413, 0]);
    both((side) => block(put, GOLD, [0.004, 0.022, 0.2], [side * 0.101, 0.38, 0]));
    for (const [z, size] of [
        [0.12, 0.022],
        [-0.12, 0.016],
    ] as const) {
        put(new SphereGeometry(size, 8, 6), GOLD, [0, 0.42 + size, z]);
        put(new ConeGeometry(size * 0.4, size * 1.5, 6), GOLD, [0, 0.42 + size * 2.5, z]);
    }
}

const [CHESTNUT, MANE, SOCK, LEATHER] = ['#8a4a22', '#e0c28a', '#efe6d6', '#1c1a1a'];

// A draft horse without its legs, which swing.
export function addHorse(put: Put): void {
    const bulk = (piece: { scale: { set(x: number, y: number, z: number): void } }) =>
        piece.scale.set(0.8, 0.95, 1.9);
    put(new SphereGeometry(0.058, 10, 8), CHESTNUT, [0, 0.215, 0], bulk);
    put(new SphereGeometry(0.052, 8, 6), CHESTNUT, [0, 0.22, -0.065]);
    const lean = (angle: number) => (piece: { rotation: { x: number } }) => {
        piece.rotation.x = angle;
    };
    put(new CylinderGeometry(0.026, 0.045, 0.13, 8), CHESTNUT, [0, 0.285, 0.115], lean(0.6));
    put(new BoxGeometry(0.036, 0.042, 0.1), CHESTNUT, [0, 0.33, 0.175], lean(0.65));
    put(new BoxGeometry(0.014, 0.012, 0.085), SOCK, [0, 0.348, 0.185], lean(0.65));
    put(new BoxGeometry(0.014, 0.13, 0.03), MANE, [0, 0.305, 0.09], lean(0.6));
    both((side) => put(new ConeGeometry(0.009, 0.026, 4), CHESTNUT, [side * 0.013, 0.372, 0.142]));
    put(new CylinderGeometry(0.008, 0.02, 0.12, 6), MANE, [0, 0.18, -0.122], lean(0.2));
    const collar = new CylinderGeometry(0.058, 0.058, 0.02, 10);
    put(collar, LEATHER, [0, 0.245, 0.082], lean(1.05));
    both((side) => block(put, LEATHER, [0.005, 0.008, 0.3], [side * 0.048, 0.2, -0.06]));
    block(put, LEATHER, [0.098, 0.008, 0.012], [0, 0.27, -0.01]);
    block(put, LEATHER, [0.04, 0.012, 0.02], [0, 0.342, 0.158]);
}

export function addHorseLeg(put: Put): void {
    put(new CylinderGeometry(0.02, 0.011, 0.11, 6), CHESTNUT, [0, -0.055, 0]);
    put(new CylinderGeometry(0.011, 0.018, 0.055, 6), SOCK, [0, -0.135, 0]);
    put(new CylinderGeometry(0.018, 0.02, 0.014, 6), '#3a2c20', [0, -0.168, 0.002]);
}
export const HORSE_HIPS: readonly (readonly [x: number, z: number, phase: number])[] = [
    [0.026, 0.07, 0],
    [-0.026, 0.07, Math.PI],
    [0.026, -0.08, Math.PI * 1.25],
    [-0.026, -0.08, Math.PI * 0.25],
];
export const HIP_HEIGHT = 0.175;

export const BODIES: Readonly<Record<StreetVehicle['name'], (put: Put) => void>> = {
    streetcar: addStreetcar,
    omnibus: addOmnibus,
    jitney: addJitney,
    engine: addEngine,
};
