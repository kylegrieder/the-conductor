import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type BufferGeometry,
} from 'three';

import { WALL } from '../scene/architecture';
import { addWords } from '../scene/block-letters';
import { addBox } from '../scene/boxes';
import { rotunda } from '../scene/california-models';
import { DISC, DISC_TURN } from '../scene/incredicoaster';
import { around, type Pieces, type Put } from '../scene/pieces';
import { SWINGS } from '../scene/silly-swings';
import { addTimber } from '../scene/timber';
import { addSunburst } from '../scene/wheel-faces';
import { addBurger } from './burger';
import { STINGER, TOWERS } from './rides';
import { DINOSAUR, MALIBOOMER, ROTUNDA, THEATER } from './solid';

function insideOut(geometry: BufferGeometry): BufferGeometry {
    const index = geometry.getIndex();
    if (index) geometry.setIndex(Array.from(index.array).toReversed());
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i++)
        normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
    return geometry;
}

const [STEEL, CAP] = ['#dfe3de', '#d9a531'];

function addMaliboomer(pieces: Pieces): void {
    const { x, z, height, turn } = MALIBOOMER;
    const put = pieces.group(x, z, 1, { turn });
    for (const [tx, tz] of TOWERS) {
        put(new BoxGeometry(0.17, height, 0.17), STEEL, [tx, height / 2, tz]);
        for (let y = 0.4; y < height; y += 0.42)
            put(new BoxGeometry(0.2, 0.035, 0.2), '#b9c4c8', [tx, y, tz]);
        put(new BoxGeometry(0.42, 0.1, 0.42), CAP, [tx, height + 0.05, tz]);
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
    const { reach, rise, core } = STINGER;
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
    put(new CylinderGeometry(core, core, 2.2, 12), '#f2c23e', [0, 1.1, 0]);
    put(new CylinderGeometry(0.95, 0.62, 0.22, 20), '#f6a53a', [0, 2.16, 0]);
    put(new ConeGeometry(0.95, 0.3, 20), '#5f9a3c', [0, 2.42, 0]);
    put(new CylinderGeometry(0.03, 0.05, 0.3, 6), '#5b4a2c', [0, 2.66, 0]);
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
        [-0.03, 0.05, '#8f9a9b'],
        [0, 0, '#b4bebe'],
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
        put(new CylinderGeometry(0.56, 0.56, 0.05, 26).rotateX(Math.PI / 2), '#d99a3c', [
            0,
            0,
            out,
        ]);
        const face = out + side * 0.03;
        for (const x of [-0.17, 0.17])
            put(new SphereGeometry(0.06, 8, 6).scale(1, 1.3, 0.4), '#4a2a16', [x, 0.12, face]);
        put(new TorusGeometry(0.27, 0.035, 5, 16, Math.PI).rotateZ(Math.PI), '#b0401c', [
            0,
            -0.05,
            face,
        ]);
    }
}

const ROADS = [
    [-0.75, 0.62, 0.5],
    [-0.2, 0.9, -0.45],
    [0.35, 0.6, 0.35],
    [0.8, 0.86, -0.6],
] as const;

// A road map of Los Angeles, and the billboard that Mulholland Madness was named on.
function addRoadMap(pieces: Pieces): void {
    const put = pieces.group(-36.25, 32.35, 1, { turn: 0.06 });
    put(new BoxGeometry(2.2, 0.95, 0.05), '#9cc07c', [0, 0.78, 0]);
    for (const [x, y, lean] of ROADS) {
        put(new BoxGeometry(0.62, 0.05, 0.06), '#d9603f', [x, y, 0], (road) => {
            road.rotation.z = lean;
        });
        put(new BoxGeometry(0.24, 0.2, 0.055), '#e8dfae', [x + 0.1, y + 0.18, 0]);
        put(new BoxGeometry(0.14, 0.12, 0.056), '#6fa9d0', [x - 0.16, y - 0.14, 0]);
    }
    for (const x of [-0.95, 0, 0.95]) put(new BoxGeometry(0.05, 0.4, 0.05), '#39465a', [x, 0.2, 0]);
    const board = { x: -34.85, z: 32.6, turn: 0.75 } as const;
    const front = pieces.group(board.x, board.z, 1, { turn: board.turn });
    front(new BoxGeometry(1, 1.25, 0.06), '#2a3c86', [0, 0.85, 0]);
    front(new BoxGeometry(0.86, 0.1, 0.07), '#6f7f95', [0, 0.72, 0], (road) => {
        road.rotation.z = 0.7;
    });
    front(new BoxGeometry(0.24, 0.13, 0.09), '#e8722a', [-0.16, 0.5, 0.01]);
    front(new BoxGeometry(0.92, 0.2, 0.06), '#2f7f4f', [0.06, 1.62, 0]);
    const look = { flat: true, glow: true } as const;
    addWords(pieces, { ...board, across: 0.06, out: 0.036 }, 'MULHOLLAND', {
        ...look,
        ...{ gap: 0.085, base: 1.57, height: 0.1, colour: '#f4f6f0' },
    });
    addWords(pieces, { ...board, out: 0.04 }, 'MADNESS', {
        ...look,
        ...{ gap: 0.135, base: 1.18, height: 0.19, colour: '#e8432f' },
    });
}

const MARQUEE = { x: -34.75, z: 42.1, turn: 2.36 } as const;
function addMaliboomerSign(pieces: Pieces): void {
    const put = pieces.group(MARQUEE.x, MARQUEE.z, 1, { turn: MARQUEE.turn });
    for (const side of [-1, 1])
        addTimber(put, '#f2c230', [side * 0.5, 0, 0], [side * 0.3, 0.62, 0], 0.07);
    put(new BoxGeometry(1.05, 0.2, 0.06), '#2f4fa0', [0, 0.62, 0]);
    const look = { gap: 0.098, base: 0.56, height: 0.13, colour: '#5fd0d8' } as const;
    addWords(pieces, { ...MARQUEE, out: 0.036 }, 'MALIBOOMER', { ...look, flat: true, glow: true });
}

// The same rotunda as today's, in the earthy colours of San Francisco's.
const CLAY: Readonly<Record<string, string>> = { '#efe4c6': '#b98a62', '#a9b8c8': '#7e949c' };
function addRotunda(pieces: Pieces): void {
    const put = pieces.group(ROTUNDA.x, ROTUNDA.z);
    rotunda((geometry, colour, ...rest) => put(geometry, CLAY[String(colour)] ?? colour, ...rest));
}

// The theatre of Golden Dreams, behind the rotunda that still stands.
function addGoldenDreams(put: Put): void {
    const { x, z, wide, deep } = THEATER;
    const across: [number, number] = [x - wide / 2, x + wide / 2];
    const along: [number, number] = [z - deep / 2, z + deep / 2];
    addBox(put, '#c49a72', across, [0, 0.95], along, WALL.arcade);
    addBox(
        put,
        '#b98d68',
        [across[0] - 0.05, across[1] + 0.05],
        [0.95, 1.03],
        [along[0] - 0.05, along[1] + 0.05],
    );
}

// A pink dinosaur in sunglasses, whose feet were a shop.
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
    addMaliboomerSign(pieces);
    addRotunda(pieces);
    addBurger(pieces);
}
