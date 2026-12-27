import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type BufferGeometry,
} from 'three';

import { around, type Put } from './pieces';

const [CREAM, WOOD, IRON] = ['#f1eadb', '#7d6a52', '#7a3d30'];
const CLOTHES = ['#c65b4a', '#e2c04f', '#5a86b8', '#efece4', '#74915a'] as const;
const SKIN = ['#b98a68', '#e0b896', '#8a5c40'] as const;

// One guest sitting down, on a seat that is `y` high.
function sitter(put: Put, x: number, y: number, z: number, i: number): void {
    const shirt = CLOTHES[i % CLOTHES.length] ?? CREAM;
    put(new BoxGeometry(0.036, 0.055, 0.03), shirt, [x, y + 0.027, z]);
    put(new BoxGeometry(0.022, 0.026, 0.022), SKIN[i % SKIN.length] ?? SKIN[0], [x, y + 0.068, z]);
}

function rows(put: Put, xs: readonly number[], y: number, zs: readonly number[]): void {
    zs.forEach((z, row) =>
        xs.forEach((x, i) => {
            // A few seats stay empty
            if ((row * 3 + i * 2) % 7 !== 5) sitter(put, x, y, z, row * 2 + i * 3);
        }),
    );
}

export function storyHull(put: Put): void {
    put(new BoxGeometry(0.13, 0.07, 0.34), '#ffffff', [0, 0.055, 0]);
    put(new ConeGeometry(0.065, 0.11, 4).rotateX(Math.PI / 2), '#ffffff', [0, 0.06, 0.22]);
}
export function storySeats(put: Put): void {
    for (const z of [-0.12, 0, 0.12]) {
        put(new BoxGeometry(0.105, 0.02, 0.04), CREAM, [0, 0.095, z]);
    }
    rows(put, [-0.034, 0.034], 0.1, [-0.12, 0, 0.12]);
}

export function canalHull(put: Put): void {
    put(new BoxGeometry(0.115, 0.07, 0.3), '#ffffff', [0, 0.055, 0]);
}
export function canalSeats(put: Put): void {
    put(new BoxGeometry(0.09, 0.02, 0.26), '#f3efe4', [0, 0.085, 0]);
    const benches = [-0.09, 0, 0.09];
    for (const z of benches) {
        put(new BoxGeometry(0.095, 0.045, 0.02), '#f7f3ea', [0, 0.112, z - 0.02]);
    }
    rows(put, [-0.026, 0.026], 0.095, benches);
}

const bowed = (wide: number, tall: number): readonly (readonly [BufferGeometry, number])[] => [
    [new BoxGeometry(wide, tall, 0.56), -0.06],
    [new CylinderGeometry(wide / 2, wide / 2, tall, 3, 1).scale(1, 1, 1.4), 0.24],
];
export function launchHull(put: Put): void {
    for (const [part, z] of bowed(0.24, 0.05)) put(part, '#ffffff', [0, 0.045, z]);
}
// A little tramp steamer with a flat canvas roof.
export function launch(put: Put): void {
    for (const [part, z] of bowed(0.27, 0.09)) put(part, '#d6ccb4', [0, 0.11, z]);
    put(new BoxGeometry(0.2, 0.02, 0.6), WOOD, [0, 0.16, -0.04]);
    put(new BoxGeometry(0.28, 0.02, 0.8), '#b5a384', [0, 0.36, -0.02]);
    put(new BoxGeometry(0.2, 0.025, 0.76), '#c2b294', [0, 0.375, -0.02]);
    for (const x of [-0.12, 0.12]) {
        for (const z of [-0.36, 0, 0.3]) {
            put(new BoxGeometry(0.012, 0.24, 0.012), IRON, [x, 0.25, z]);
        }
    }
    put(new CylinderGeometry(0.03, 0.035, 0.36, 8), IRON, [0, 0.34, 0.06]);
    put(new CylinderGeometry(0.045, 0.03, 0.03, 8), IRON, [0, 0.53, 0.06]);
    rows(put, [-0.08, 0.08], 0.17, [-0.3, -0.21, -0.12, -0.03, 0.15, 0.24]);
}

export function submarine(put: Put): void {
    const [yellow, blue] = ['#f2c414', '#2c5fb0'];
    put(new SphereGeometry(1, 8, 14).scale(0.13, 0.09, 0.6), yellow, [0, 0.07, 0]);
    put(new BoxGeometry(0.12, 0.025, 0.88), yellow, [0, 0.15, 0]);
    put(new SphereGeometry(1, 6, 14).scale(0.135, 0.03, 0.61), blue, [0, 0.045, 0]);
    put(new BoxGeometry(0.09, 0.12, 0.24), yellow, [0, 0.2, 0.08]);
    put(new BoxGeometry(0.1, 0.04, 0.1), blue, [0, 0.22, 0.14]);
    put(new BoxGeometry(0.015, 0.12, 0.1), yellow, [0, 0.15, -0.49]);
}

// A hollowed cypress log, whose guests sit one behind another.
export function log(put: Put): void {
    const [bark, inside] = ['#6b4a30', '#a97f55'];
    put(new CylinderGeometry(0.085, 0.075, 0.5, 8).rotateX(Math.PI / 2), bark, [0, 0.055, 0]);
    put(new BoxGeometry(0.1, 0.02, 0.4), inside, [0, 0.135, -0.01]);
    rows(put, [0], 0.13, [-0.16, -0.07, 0.02, 0.11]);
}

// A round raft that carries eight, in different clothes so that its slow turning shows.
export function rapidsRaft(put: Put): void {
    put(new CylinderGeometry(0.12, 0.1, 0.07, 10), '#2a2a2c', [0, 0.045, 0]);
    put(new TorusGeometry(0.115, 0.03, 5, 10).rotateX(Math.PI / 2), '#c8502a', [0, 0.075, 0]);
    put(new CylinderGeometry(0.03, 0.03, 0.04, 6), '#e8c24a', [0, 0.1, 0]);
    around(8, (angle, i) => sitter(put, Math.sin(angle) * 0.08, 0.08, Math.cos(angle) * 0.08, i));
}
