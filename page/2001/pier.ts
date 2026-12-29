import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type BufferGeometry,
} from 'three';

import { addBox } from '../scene/boxes';
import { DISC, DISC_TURN } from '../scene/incredicoaster';
import { around, type Pieces, type Put } from '../scene/pieces';
import { SWINGS } from '../scene/silly-swings';
import { addSunburst } from '../scene/wheel-faces';
import { THEATER } from './solid';

// Three towers that shot guests up towards the sky, where OpenHistoricalMap has them.
export const MALIBOOMER = { x: -35.66, z: 43.2, height: 5.5 } as const;
function insideOut(geometry: BufferGeometry): BufferGeometry {
    const index = geometry.getIndex();
    if (index) geometry.setIndex(Array.from(index.array).toReversed());
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i++)
        normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
    return geometry;
}

const [STEEL, SEAT, CAP] = ['#e8e6dc', '#3f8fbf', '#e2702a'];

function addMaliboomer(pieces: Pieces): void {
    const { x, z, height } = MALIBOOMER;
    const put = pieces.group(x, z, 1, { turn: 0.5 });
    for (const [tx, tz, seats] of [
        [0, -0.42, 0.62],
        [-0.42, 0.34, 1.7],
        [0.42, 0.34, 3.1],
    ] as const) {
        put(new BoxGeometry(0.17, height, 0.17), STEEL, [tx, height / 2, tz]);
        for (let y = 0.4; y < height; y += 0.42)
            put(new BoxGeometry(0.2, 0.035, 0.2), '#b9c4c8', [tx, y, tz]);
        put(new BoxGeometry(0.42, 0.1, 0.42), CAP, [tx, height + 0.05, tz]);
        put(new BoxGeometry(0.5, 0.16, 0.5), SEAT, [tx, seats, tz]);
        // The clear shields that kept the screams from the houses near by
        put(new BoxGeometry(0.56, 0.1, 0.56), '#cfe6ee', [tx, seats + 0.13, tz]);
    }
    put(new BoxGeometry(1.7, 0.08, 1.6), '#d8b27c', [0, 0.04, 0]);
}

// The bands of peel, as angles from the top, with gaps to see the swings through.
const PEEL = [
    [0.34, 0.72],
    [0.84, 1.16],
    [1.28, 1.6],
    [1.72, 2.02],
] as const;

// A giant peeled orange, which the swings flew round inside.
function addOrangeStinger(pieces: Pieces): void {
    const put = pieces.group(SWINGS.x, SWINGS.z);
    const [reach, rise] = [1.3, 1.25];
    for (const [from, to] of PEEL) {
        for (const [size, colour] of [
            [reach, '#ee7d1c'],
            [reach - 0.03, '#f8dba0'],
        ] as const) {
            const band = new SphereGeometry(size, 26, 3, 0, Math.PI * 2, from, to - from);
            // Seen from within, the peel is pale
            put(size === reach ? band : insideOut(band), colour, [0, rise, 0]);
        }
    }
    around(6, (angle) => {
        const rib = new TorusGeometry(reach - 0.015, 0.03, 4, 14, 1.72).rotateZ(-0.46);
        put(rib.rotateY(angle), '#d96a14', [0, rise, 0]);
    });
    put(new CylinderGeometry(0.2, 0.28, 2.2, 12), '#f2c23e', [0, 1.1, 0]);
    put(new CylinderGeometry(0.95, 0.62, 0.22, 20), '#f6a53a', [0, 2.16, 0]);
    put(new ConeGeometry(0.95, 0.3, 20), '#5f9a3c', [0, 2.42, 0]);
    put(new CylinderGeometry(0.03, 0.05, 0.3, 6), '#5b4a2c', [0, 2.66, 0]);
    around(16, (angle) => {
        const at = [Math.cos(angle) * 0.86, 0, Math.sin(angle) * 0.86] as const;
        put(new CylinderGeometry(0.006, 0.006, 1.15, 3), '#d8d8d0', [at[0], 1.5, at[2]]);
        // Seats like bees, all yellow and black
        put(new BoxGeometry(0.09, 0.08, 0.09), '#f4cf30', [at[0], 0.93, at[2]]);
        put(new BoxGeometry(0.095, 0.02, 0.095), '#2b2620', [at[0], 0.94, at[2]]);
    });
}

// The silver head with its round ears that stood behind California Screamin's loop.
function addLoopHead(pieces: Pieces): void {
    const { x, y, z } = DISC;
    const put = pieces.group(x, z, 1, { turn: DISC_TURN });
    const disc = (at: readonly [number, number], size: number, colour: string, out: number) =>
        put(new CylinderGeometry(size, size, 0.05, 30).rotateX(Math.PI / 2), colour, [
            at[0],
            y + at[1],
            out,
        ]);
    const [head, ear] = [1.12, 0.66];
    for (const [out, grow, colour] of [
        [-0.03, 0.05, '#c9a566'],
        [0, 0, '#b59a4c'],
    ] as const) {
        disc([0, 0], head + grow, colour, out);
        for (const side of [-1, 1]) disc([side * 1.12, 1.14], ear + grow, colour, out);
    }
}

export function addSunFaces(put: Put): void {
    addSunburst(put, 'south');
    // Only the side towards the park had a face
    for (const side of [1]) {
        const out = side * 0.5;
        put(new CylinderGeometry(0.56, 0.56, 0.05, 26).rotateX(Math.PI / 2), '#f7b52c', [
            0,
            0,
            out,
        ]);
        const face = out + side * 0.03;
        for (const x of [-0.17, 0.17])
            put(new SphereGeometry(0.06, 8, 6).scale(1, 1.3, 0.4), '#6b3514', [x, 0.12, face]);
        put(new TorusGeometry(0.27, 0.035, 5, 16, Math.PI).rotateZ(Math.PI), '#b0401c', [
            0,
            -0.05,
            face,
        ]);
    }
}

// The folded road map that Mulholland Madness was hidden behind.
function addRoadMap(pieces: Pieces): void {
    const put = pieces.group(-36, 32.35, 1, { turn: 0.06 });
    const folds = 7;
    for (let i = 0; i < folds; i++) {
        const lean = i % 2 ? 0.3 : -0.3;
        const panel = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = lean;
        };
        const x = (i - (folds - 1) / 2) * 0.44;
        const [road, sky] = [0.5 + ((i * 7) % 5) * 0.11, 1.32 - ((i * 5) % 3) * 0.07];
        put(new BoxGeometry(0.46, 1.1, 0.04), i % 2 ? '#7fae5c' : '#6f9f50', [x, 0.75, 0], panel);
        put(new BoxGeometry(0.47, 0.14, 0.05), '#9fcbe6', [x, sky, 0], panel);
        put(new BoxGeometry(0.47, 0.07, 0.05), '#8b8d90', [x, road, 0], panel);
        put(new BoxGeometry(0.05, 0.7, 0.05), '#8b8d90', [x + 0.08, 0.62, 0], panel);
    }
    // The shield of Highway 101
    put(
        new CylinderGeometry(0.15, 0.15, 0.05, 6).rotateX(Math.PI / 2),
        '#2d5fa8',
        [0.9, 0.95, 0.1],
    );
}

// The theatre of Golden Dreams, behind the rotunda that still stands.
function addGoldenDreams(put: Put): void {
    const { x, z, wide, deep } = THEATER;
    const across: [number, number] = [x - wide / 2, x + wide / 2];
    const along: [number, number] = [z - deep / 2, z + deep / 2];
    addBox(put, '#cbb18a', across, [0, 0.95], along);
    addBox(
        put,
        '#b98d68',
        [across[0] - 0.05, across[1] + 0.05],
        [0.95, 1.03],
        [along[0] - 0.05, along[1] + 0.05],
    );
}

// A pink dinosaur in sunglasses, whose feet were a shop.
export const DINOSAUR = { x: -34.6, z: 33.4 } as const;
function addDinosaur(pieces: Pieces): void {
    const put = pieces.group(DINOSAUR.x, DINOSAUR.z, 1, { turn: 0.5 });
    const [pink, spot, ink] = ['#e8669a', '#f4d03c', '#1d1b22'];
    put(new SphereGeometry(0.36, 14, 10).scale(1.05, 1, 1.3), pink, [0, 0.36, 0]);
    put(new CylinderGeometry(0.1, 0.22, 0.62, 10), pink, [0, 0.72, 0.24], (neck) => {
        neck.rotation.x = 0.25;
    });
    put(new SphereGeometry(0.16, 12, 8).scale(1, 0.85, 1.4), pink, [0, 1.02, 0.4]);
    put(new ConeGeometry(0.2, 0.9, 8), pink, [0, 0.24, -0.6], (tail) => {
        tail.rotation.x = -Math.PI / 2 + 0.2;
    });
    put(new BoxGeometry(0.34, 0.09, 0.1), ink, [0, 1.07, 0.55]);
    for (const [sx, sy, sz] of [
        [0.33, 0.5, 0.1],
        [-0.33, 0.45, 0.2],
        [0.3, 0.35, -0.25],
        [-0.3, 0.55, -0.15],
    ] as const)
        put(new SphereGeometry(0.07, 7, 5), spot, [sx, sy, sz]);
    addBox(put, '#2f9a96', [-0.42, 0.42], [0.3, 0.33], [0.36, 0.62]);
}

export function addPier2001(pieces: Pieces): void {
    addGoldenDreams(pieces.group(0, 0));
    addDinosaur(pieces);
    addMaliboomer(pieces);
    addOrangeStinger(pieces);
    addLoopHead(pieces);
    addRoadMap(pieces);
}
