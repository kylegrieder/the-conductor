import { BoxGeometry, CylinderGeometry } from 'three';

import { between, createRandom, pick } from '../scene/random';
import type { Pieces, Put } from '../scene/pieces';
import { wedge } from '../scene/shapes';
import { BACKS } from './shops';

const [STUCCO, ROOF, DOOR, GLASS] = ['#c9c2b2', '#8b8880', '#5d6a62', '#3a444a'];
const STREET_X = 0.4;
// The yard's own sheds stand further from the street than the shops do.
const YARD_FROM = 7.5;

// What no guest was meant to see: doors, high windows, drains and a loading bay.
function addRear(put: Put, length: number, height: number, seed: number): void {
    const bays = Math.max(1, Math.round(length / 0.62));
    for (let i = 0; i < bays; i++) {
        const x = ((i + 0.5) / bays - 0.5) * length;
        const kind = (i * 2 + seed) % 5;
        put(new BoxGeometry(0.018, height, 0.02), '#a8a294', [
            x - length / bays / 2,
            height / 2,
            0,
        ]);
        put(new BoxGeometry(0.16, 0.08, 0.012), GLASS, [x + 0.06, height * 0.74, 0]);
        if (kind === 0) {
            put(new BoxGeometry(0.34, 0.3, 0.016), '#8d968f', [x, 0.2, 0]);
            put(new BoxGeometry(0.44, 0.07, 0.2), '#a39d90', [x, 0.035, 0.1]);
            put(new BoxGeometry(0.46, 0.02, 0.22), '#7f6a52', [x, 0.4, 0.1], (roof) => {
                roof.rotation.x = 0.2;
            });
        } else if (kind < 3) {
            put(new BoxGeometry(0.1, 0.21, 0.014), DOOR, [x - 0.08, 0.105, 0]);
            put(new BoxGeometry(0.16, 0.014, 0.1), '#8a8478', [x - 0.08, 0.235, 0.05]);
        } else {
            put(new BoxGeometry(0.16, 0.12, 0.08), '#a7aaa6', [x, 0.06, 0.04]);
            put(new CylinderGeometry(0.022, 0.022, height * 0.7, 6), '#b4b7b4', [
                x + 0.12,
                height * 0.6,
                0.03,
            ]);
        }
    }
}

// Tar and gravel, with the vents and boxes that aerial photographs show behind the fronts.
function addRoof(put: Put, [width, height, depth]: readonly [number, number, number], i: number) {
    put(new BoxGeometry(width - 0.1, 0.02, depth - 0.1), ROOF, [0, height + 0.01, 0]);
    for (let j = 0; j < 5; j++) {
        const at = [((j * 0.37 + i * 0.2) % 0.7) - 0.35, (j + 0.5) / 5 - 0.5] as const;
        const size = 0.12 + ((i + j) % 3) * 0.05;
        put(new BoxGeometry(size, 0.1, size), j % 2 ? '#b9b6ae' : '#a19d94', [
            at[0] * width,
            height + 0.06,
            at[1] * depth * 0.9,
        ]);
    }
}

function addHalls(pieces: Pieces): void {
    BACKS.forEach(([x, z, width, depth, height], i) => {
        const put = pieces.group(x, z);
        const isShed = x > YARD_FROM || x < -4.2;
        put(new BoxGeometry(width, height, depth), isShed ? '#b9b4a4' : STUCCO, [0, height / 2, 0]);
        if (isShed) {
            const along =
                width > depth
                    ? wedge(depth + 0.12, 0.2, width + 0.1).rotateY(Math.PI / 2)
                    : wedge(width + 0.12, 0.2, depth + 0.1);
            put(along, i % 2 ? '#a3a7a6' : '#9a8672', [0, height, 0]);
        } else addRoof(put, [width, height, depth], i);
        const away = x < STREET_X ? -1 : 1;
        const rear = pieces.group(x + (away * width) / 2, z, 1, { turn: (away * Math.PI) / 2 });
        addRear(rear, depth, height, i);
        if (width > 2)
            for (const side of [-1, 1]) {
                const turn = side < 0 ? Math.PI : 0;
                const end = pieces.group(x, z + (side * depth) / 2, 1, { turn });
                addRear(end, width, height, i + 1);
            }
    });
}

const PAINT = ['#b8483c', '#4a6f8a', '#d8cba8', '#5f7a56', '#e0dccf'] as const;

function addTruck(put: Put, colour: string): void {
    put(new BoxGeometry(0.22, 0.2, 0.42), '#d9d3c2', [0, 0.17, -0.06]);
    put(new BoxGeometry(0.2, 0.13, 0.15), colour, [0, 0.13, 0.23]);
    put(new BoxGeometry(0.17, 0.05, 0.1), GLASS, [0, 0.19, 0.24]);
    for (const z of [-0.18, 0.22]) put(new BoxGeometry(0.23, 0.07, 0.08), '#2c2b2a', [0, 0.035, z]);
}

const TRUCKS = [
    [4.8, -18.2, 0.1],
    [5.2, -20.6, 0.3],
    [9.4, -18.6, 1.5],
    [9.9, -14.9, 1.4],
    [10.8, -20.2, 0.4],
    [13.8, -16.6, 2.2],
    [16.2, -19, 0.2],
    [12.4, -25.2, 1.35],
] as const;

// Timber, crates and whatever else a park still being built had lying about.
function addStores(pieces: Pieces): void {
    const random = createRandom(63);
    for (let i = 0; i < 74; i++) {
        const [x, z] = [between(random, 4.9, 16.4), between(random, -23.2, -14.2)];
        const taken = BACKS.some(
            ([left, top, width, depth]) =>
                Math.abs(x - left) < width / 2 + 0.3 && Math.abs(z - top) < depth / 2 + 0.3,
        );
        if (taken || TRUCKS.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.5)) continue;
        const put = pieces.group(x, z, 1, { turn: between(random, 0, 3) });
        const isTimber = random() < 0.5;
        const [wide, high] = [between(random, 0.1, 0.3), between(random, 0.05, 0.18)];
        put(
            new BoxGeometry(isTimber ? 0.14 : wide, high, isTimber ? 0.6 : wide),
            isTimber ? '#b89a6a' : pick(random, ['#8a7a62', '#a9a294', '#6f7f86', '#9a5a48']),
            [0, high / 2, 0],
        );
    }
}

export function addBackstage(pieces: Pieces): void {
    addHalls(pieces);
    TRUCKS.forEach(([x, z, turn], i) =>
        addTruck(pieces.group(x, z, 1, { turn }), PAINT[i % PAINT.length] ?? PAINT[0]),
    );
    addStores(pieces);
}
