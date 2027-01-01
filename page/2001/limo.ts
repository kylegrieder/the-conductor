import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { addWords } from '../scene/block-letters';
import { addBox } from '../scene/boxes';
import type { Pieces, Put } from '../scene/pieces';
import { slopes } from '../scene/storefronts';
import { LIMO } from './solid';

const [STUCCO, GREEN, PINK, GLASS] = ['#f1e4c4', '#4da446', '#e28aa4', '#5f94d6'];
const { west, front } = LIMO;

// Hills like a cartoon's, rising one behind another over the ride's front.
function addHills(put: Put): void {
    for (const [x, size, high, back, colour] of [
        [0.9, 1.05, 1.28, 0, '#3d8f45'],
        [2.9, 1.2, 1.16, 0, GREEN],
        [1.9, 1, 1.02, 0.05, '#5cb54e'],
        [3.75, 0.62, 0.98, 0.07, '#3d8f45'],
    ] as const)
        put(
            new CylinderGeometry(size, size, 0.1, 30).rotateX(Math.PI / 2).scale(1, high / size, 1),
            colour,
            [west + x, 0, front - 0.16 + back],
        );
}

// Union Station by its arched door, with its clock tower beside it.
function addStation(put: Put): void {
    addBox(put, STUCCO, [west + 0.2, west + 1.25], [0, 0.5], [front - 0.1, front + 0.1]);
    put(slopes(1.12, 0.26, 0.24, 0.02), STUCCO, [west + 0.72, 0.5, front]);
    const arch = new CylinderGeometry(0.17, 0.17, 0.03, 18).rotateX(Math.PI / 2);
    put(arch, '#c2543c', [west + 0.72, 0.42, front + 0.1]);
    addBox(put, '#3f7fb8', [west + 0.55, west + 0.89], [0, 0.42], [front + 0.09, front + 0.115]);
    addBox(put, '#26323c', [west + 0.62, west + 0.82], [0, 0.34], [front + 0.11, front + 0.125]);
    addBox(put, STUCCO, [west + 1.3, west + 1.55], [0, 1.02], [front - 0.12, front + 0.12]);
    put(new ConeGeometry(0.19, 0.2, 4).rotateY(Math.PI / 4), '#d0705c', [
        west + 1.425,
        1.12,
        front,
    ]);
    const clock = new CylinderGeometry(0.085, 0.085, 0.02, 16).rotateX(Math.PI / 2);
    put(clock, '#fbf6e6', [west + 1.425, 0.8, front + 0.125]);
}

// City Hall, and the glass drums of the Bonaventure.
function addTowers(put: Put): void {
    const x = west + 1.72;
    put(new BoxGeometry(0.34, 1.3, 0.12), '#e6edf0', [x, 0.75, front - 0.05]);
    put(new BoxGeometry(0.24, 0.3, 0.12), '#e6edf0', [x, 1.52, front - 0.05]);
    put(new ConeGeometry(0.15, 0.24, 4).rotateY(Math.PI / 4), '#2f9a96', [x, 1.79, front - 0.05]);
    for (const row of [0.98, 1.12, 1.26, 1.4])
        put(new BoxGeometry(0.28, 0.05, 0.13), '#7fa4bd', [x, row, front - 0.05]);
    for (const [away, high] of [
        [0.36, 1.18],
        [0.52, 1.42],
        [0.68, 1.24],
    ] as const)
        put(new CylinderGeometry(0.1, 0.1, high, 12), GLASS, [x + away, high / 2, front - 0.06]);
}

// The pink hotel in Beverly Hills, and the letters on the hill.
function addHillside(pieces: Pieces, put: Put): void {
    addBox(put, PINK, [west + 3, west + 3.42], [0.86, 1.22], [front - 0.12, front - 0.02]);
    addBox(put, '#4a7a62', [west + 2.82, west + 3.02], [0.86, 1.36], [front - 0.12, front]);
    for (const x of [3.08, 3.22, 3.36])
        addBox(
            put,
            '#a3415f',
            [west + x - 0.035, west + x + 0.035],
            [1.02, 1.14],
            [front - 0.03, front - 0.01],
        );
    const hill = { x: west + 0.62, z: front, turn: 0, out: -0.04 };
    addWords(pieces, hill, 'HOLLYWOOD', { gap: 0.1, base: 1.1, height: 0.11, colour: '#ffffff' });
    for (const [x, high] of [
        [3.9, 0.8],
        [4.06, 0.66],
    ] as const) {
        put(new CylinderGeometry(0.02, 0.03, high, 6), '#b4493a', [west + x, high / 2, front]);
        put(new SphereGeometry(0.14, 7, 4).scale(1, 0.45, 1), '#56b04c', [west + x, high, front]);
    }
}

// Angels Flight and the mouth of a freeway's tunnel, where the limousines went in.
function addTunnel(put: Put): void {
    addBox(put, '#3a86b8', [west + 2.2, west + 2.42], [0, 0.8], [front - 0.1, front + 0.08]);
    addBox(put, '#d8745c', [west + 2.5, west + 2.98], [0, 0.66], [front - 0.1, front + 0.1]);
    addBox(put, '#3a86b8', [west + 2.45, west + 3.03], [0.66, 0.73], [front - 0.1, front + 0.12]);
    addBox(put, '#26323c', [west + 2.6, west + 2.88], [0, 0.4], [front + 0.09, front + 0.115]);
    const mouth = new CylinderGeometry(0.3, 0.3, 0.06, 20).rotateX(Math.PI / 2);
    put(mouth, '#f0c44a', [west + 3.48, 0.2, front + 0.06]);
    const dark = new CylinderGeometry(0.22, 0.22, 0.07, 20).rotateX(Math.PI / 2);
    put(dark, '#26323c', [west + 3.48, 0.2, front + 0.065]);
}

function addMarquee(pieces: Pieces): void {
    const x = west + 0.98;
    const put = pieces.group(x, front);
    for (let point = 0; point < 5; point++)
        put(new ConeGeometry(0.14, 0.42, 3), '#f2c230', [0, 0.92, 0.1], (ray) => {
            const angle = (point / 5) * Math.PI * 2;
            ray.position.x += Math.sin(angle) * 0.17;
            ray.position.y += Math.cos(angle) * 0.17;
            ray.rotation.z = -angle;
        });
    put(new BoxGeometry(0.86, 0.32, 0.05), '#22356f', [0, 0.9, 0.17]);
    const look = { gap: 0.088, height: 0.11, colour: '#ef3b36', flat: true, glow: true } as const;
    const board = { x, z: front, turn: 0, out: 0.2 };
    addWords(pieces, board, 'SUPERSTAR', { ...look, base: 0.92 });
    addWords(pieces, board, 'LIMO', { ...look, base: 0.77 });
}

// A painted Los Angeles that lasted as long as the ride behind it, which was less than a year.
export function addLimoFront(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addHills(put);
    addStation(put);
    addTowers(put);
    addHillside(pieces, put);
    addTunnel(put);
    addMarquee(pieces);
}
