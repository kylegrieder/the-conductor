import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    Group,
    IcosahedronGeometry,
    SphereGeometry,
    type Object3D,
} from 'three';

import { addWords } from '../block-letters';
import { ARCADE_EAVES, arcadeColumns } from '../garden-dining';
import { archAt, GATE_HALF, GATE_TOWER, GATEWAYS } from '../garden-gateways';
import { around, createPieces, type Pieces, type Put } from '../pieces';
import { wedge } from '../shapes';
import type { Point } from '../timber';
import { createDecor, placeIn, type Frame, type Site } from './kit';

const [RED, MAROON, GOLD, CREAM] = ['#c8202a', '#7d1626', '#e2ab35', '#f2dfae'];
const [PLUM, STONE, BLOSSOM] = ['#6b1d4f', '#8d95a0', '#e0527f'];
const PAPER = ['#c8202a', '#e9a820', '#3a8fb0', '#8a56a8'] as const;

// A little over life size, or nobody would see them from the air.
const LARGER = 1.35;

interface Festival {
    readonly pieces: Pieces;
    readonly bulb: (at: Point, colour: string, bright?: number) => void;
}

// A paper lantern by its middle, with a gold cap, a tassel and a light inside.
function addLantern({ pieces, bulb }: Festival, [x, y, z]: Point, small: number, colour = RED) {
    const size = small * LARGER;
    const put = pieces.group(x, z);
    put(new SphereGeometry(size, 8, 5).scale(1, 0.8, 1), colour, [0, y, 0]);
    for (const side of [-1, 1]) {
        const rim = new CylinderGeometry(size * 0.45, size * 0.45, size * 0.2, 6);
        put(rim, GOLD, [0, y + side * size * 0.78, 0]);
    }
    put(new ConeGeometry(size * 0.2, size * 0.9, 4), GOLD, [0, y - size * 1.3, 0]);
    bulb([x, y, z], colour === RED ? '#ff5a3c' : '#ffb84a', 0.9);
}

// Three discs in the shape that everybody knows.
function addEars(put: Put, [x, y, z]: Point, size: number, colour: string): void {
    for (const [across, up, share] of [
        [0, 0, 1],
        [-0.95, 0.85, 0.62],
        [0.95, 0.85, 0.62],
    ] as const) {
        const at = [x + across * size, y + up * size, z] as const;
        const disc = (radius: number, deep: number) =>
            new CylinderGeometry(radius, radius, deep, 14).rotateX(Math.PI / 2);
        put(disc(size * share, 0.03), GOLD, at);
        put(disc(size * share * 0.78, 0.036), colour, at);
    }
}

function addSign(pieces: Pieces, frame: Frame, base: number, wide: number): void {
    const put = pieces.group(frame.x, frame.z, 1, { turn: frame.turn });
    put(new BoxGeometry(wide, 0.13, 0.03), MAROON, [0, base + 0.065, 0]);
    put(new BoxGeometry(wide * 0.97, 0.1, 0.036), GOLD, [0, base + 0.065, 0]);
    for (const turn of [0, Math.PI])
        addWords(pieces, { ...frame, turn: frame.turn + turn, out: 0.021 }, 'LUNAR NEW YEAR', {
            gap: (wide * 0.9) / 14,
            base: base + 0.04,
            colour: MAROON,
            height: 0.05,
            flat: true,
        });
}

// A seated guardian lion on its plinth.
function addLion(put: Put, x: number, z: number): void {
    put(new BoxGeometry(0.1, 0.08, 0.12), '#b3aa9a', [x, 0.04, z]);
    put(new SphereGeometry(0.045, 7, 5).scale(1, 1.25, 1.15), STONE, [x, 0.12, z - 0.015]);
    put(new IcosahedronGeometry(0.042, 1), STONE, [x, 0.195, z + 0.015]);
    put(new BoxGeometry(0.036, 0.026, 0.03), STONE, [x, 0.186, z + 0.055]);
    for (const side of [-1, 1])
        put(new CylinderGeometry(0.012, 0.015, 0.08, 5), STONE, [
            x + side * 0.022,
            0.115,
            z + 0.04,
        ]);
}

function dressGateway(festival: Festival, gate: Frame): void {
    const { pieces } = festival;
    const put = pieces.group(gate.x, gate.z, 1, { turn: gate.turn });
    addSign(pieces, gate, archAt(0) + 0.015, 0.74);
    addEars(put, [0, archAt(0) + 0.2, 0], 0.07, PLUM);
    for (const side of [-1, 1]) {
        // Bunches of firecrackers, hung from the top of each tower
        for (let i = 0; i < 9; i++) {
            const angle = (i / 9) * Math.PI * 2;
            const long = 0.16 + (i % 3) * 0.05;
            put(new ConeGeometry(0.016, long, 4), i % 4 ? RED : '#ea7a24', [
                side * GATE_HALF + Math.sin(angle) * 0.075,
                GATE_TOWER - 0.03 - long / 2,
                Math.cos(angle) * 0.075,
            ]);
        }
        put(new BoxGeometry(0.1, 0.13, 0.17), MAROON, [side * GATE_HALF, 0.11, 0]);
        addEars(put, [side * GATE_HALF, 0.11, 0.08], 0.02, MAROON);
        addLion(put, side * (GATE_HALF + 0.17), 0.12);
    }
    const place = placeIn(gate);
    for (const x of [-0.34, -0.17, 0, 0.17, 0.34]) {
        const size = x ? 0.042 : 0.058;
        addLantern(festival, place([x, archAt(x) - 0.18, 0]), size);
    }
}

// The tall festival arch over the way in from Buena Vista Street.
const ARCH: Frame = { x: -6.7, z: 30.15, turn: -0.735 };
const ARCH_HALF = 0.68;
function addArch(pieces: Pieces): void {
    const put = pieces.group(ARCH.x, ARCH.z, 1, { turn: ARCH.turn });
    for (const side of [-1, 1]) {
        const x = side * ARCH_HALF;
        put(new BoxGeometry(0.2, 0.3, 0.2), CREAM, [x, 0.15, 0]);
        put(new BoxGeometry(0.14, 0.22, 0.212), MAROON, [x, 0.16, 0]);
        addEars(put, [x, 0.19, 0.1], 0.03, RED);
        put(new BoxGeometry(0.1, 0.84, 0.1), MAROON, [x, 0.71, 0]);
        put(new BoxGeometry(0.12, 0.12, 0.12), '#4f8fb5', [x, 1.16, 0]);
    }
    put(new BoxGeometry(ARCH_HALF * 2, 0.06, 0.05), MAROON, [0, 1.18, 0]);
    addSign(pieces, ARCH, 1.2, 1.1);
}

// Food stalls along the water and the terraces, by their middles and the way that they face.
export const STALLS = [
    { x: -32.7, z: 35.5, turn: 0.9 },
    { x: -29.7, z: 33, turn: 0.1 },
    { x: -26.1, z: 32.6, turn: 0.1 },
    { x: -20.6, z: 33, turn: 0 },
    { x: -14.3, z: 30, turn: 0.3 },
    { x: -18, z: 35.9, turn: -2 },
] as const;

function addStall(festival: Festival, stall: Frame, i: number): void {
    const put = festival.pieces.group(stall.x, stall.z, 1, { turn: stall.turn });
    put(new BoxGeometry(0.42, 0.11, 0.2), i % 2 ? '#a8322c' : '#3f7a68', [0, 0.055, 0]);
    put(new BoxGeometry(0.46, 0.014, 0.25), CREAM, [0, 0.117, 0]);
    put(new BoxGeometry(0.4, 0.2, 0.02), '#5d4434', [0, 0.2, -0.09]);
    for (const x of [-0.21, 0.21]) put(new BoxGeometry(0.018, 0.3, 0.018), GOLD, [x, 0.15, 0.1]);
    put(wedge(0.34, 0.09, 0.54).rotateY(Math.PI / 2), i % 2 ? GOLD : RED, [0, 0.3, 0.01]);
    put(new BoxGeometry(0.34, 0.06, 0.014), MAROON, [0, 0.3, 0.175]);
    put(new BoxGeometry(0.3, 0.035, 0.018), GOLD, [0, 0.3, 0.176]);
    const place = placeIn(stall);
    for (const x of [-0.24, 0.24])
        addLantern(festival, place([x, 0.25, 0.17]), 0.03, PAPER[i % PAPER.length]);
}

// Yellow lanterns under the northern roof of the arcade, and red ones under the rest.
function addArcadeLanterns(festival: Festival): void {
    const columns = arcadeColumns();
    columns.forEach(([x, z], i) => {
        const put = festival.pieces.group(x, z);
        put(new CylinderGeometry(0.03, 0.034, 0.16, 6), '#3a8a8c', [0, 0.12, 0]);
        put(new CylinderGeometry(0.036, 0.036, 0.03, 6), RED, [0, 0.21, 0]);
        // Columns come in pairs across the walk, and the next along is two further on
        const [next, facing] = [columns[i + 2], columns[i % 2 ? i - 1 : i + 1]];
        if (!next || !facing || Math.hypot(next[0] - x, next[1] - z) > 0.85) return;
        const wide = Math.hypot(facing[0] - x, facing[1] - z);
        const [ox, oz] = [((x - facing[0]) / wide) * 0.07, ((z - facing[1]) / wide) * 0.07];
        for (const share of [0.17, 0.5, 0.83]) {
            const at: Point = [
                x + (next[0] - x) * share + ox,
                ARCADE_EAVES - (share === 0.5 ? 0.085 : 0.05),
                z + (next[1] - z) * share + oz,
            ];
            addLantern(festival, at, 0.034, i < 8 ? '#e9a820' : RED);
        }
    });
}

// Curtains of red tags with a wish on each, beside a tree in blossom.
const WISHES: Frame = { x: -37.69, z: 37.16, turn: -Math.PI / 2 };
function addWishingWall({ pieces }: Festival, random: () => number): void {
    const put = pieces.group(WISHES.x, WISHES.z, 1, { turn: WISHES.turn });
    for (const x of [-0.27, 0, 0.27]) {
        put(new BoxGeometry(0.15, 0.24, 0.014), MAROON, [x, 0.14, -0.02]);
        addEars(put, [x, 0.14, -0.005], 0.026, MAROON);
    }
    for (let i = 0; i < 90; i++) {
        const x = (i % 2 ? 0.135 : -0.135) + (random() - 0.5) * 0.1;
        const tag = new BoxGeometry(0.022, 0.026, 0.006);
        put(tag, i % 3 ? '#d8452e' : '#e8764a', [x, 0.05 + random() * 0.24, random() * 0.025]);
    }
    put(new BoxGeometry(0.76, 0.045, 0.02), RED, [0, 0.305, 0.02]);
    put(new BoxGeometry(0.5, 0.02, 0.024), GOLD, [0, 0.305, 0.02]);
}

// Red cloth and many-coloured lanterns round the bandstand, with a sign towards the tables.
const BANDSTAND: Frame = { x: -39.52, z: 33.56, turn: Math.PI / 2 - 0.37 };
function dressBandstand(festival: Festival): void {
    const { pieces } = festival;
    const place = placeIn(BANDSTAND);
    const put = pieces.group(BANDSTAND.x, BANDSTAND.z, 1, { turn: BANDSTAND.turn });
    for (const x of [-0.3, -0.18, 0.18, 0.3])
        put(new BoxGeometry(0.09, 0.3, 0.02), Math.abs(x) > 0.2 ? RED : MAROON, [x, 0.27, 0.27]);
    addEars(put, [0, 0.24, 0.27], 0.06, MAROON);
    const [x, , z] = place([0, 0, 0.3]);
    addSign(pieces, { x, z, turn: BANDSTAND.turn }, 0.36, 0.5);
    for (let k = 0; k < 6; k++)
        addLantern(
            festival,
            place([-0.38 + k * 0.152, 0.44, 0.34]),
            0.034,
            PAPER[k % PAPER.length],
        );
}

// Poles along the parade's way, where the map has its lamps, each with a banner and lanterns.
const MAPPED_POLES = [
    [-36.5, 34.21],
    [-36.04, 36.6],
    [-36, 38.22],
    [-35.68, 33.15],
] as const;
// The rest stand between the terraces and the water.
const MORE_POLES = [
    [-26.8, 33.7],
    [-25.15, 32.65],
    [-20.65, 35.05],
    [-17.2, 32.2],
    [-15.2, 31.55],
    [-12.7, 30.3],
    [-10.4, 31.25],
    [-7.7, 32],
] as const;
export const POLES = [...MAPPED_POLES, ...MORE_POLES];
function addPole(festival: Festival, [x, z]: readonly [number, number], k: number): void {
    const put = festival.pieces.group(x, z);
    put(new CylinderGeometry(0.012, 0.016, 0.62, 5), '#4c7f78', [0, 0.31, 0]);
    put(new BoxGeometry(0.2, 0.012, 0.012), '#4c7f78', [0, 0.6, 0]);
    const banner = k % 2 ? MAROON : '#e0a72c';
    put(new BoxGeometry(0.1, 0.24, 0.008), banner, [0.07, 0.47, 0]);
    addEars(put, [0.07, 0.47, 0], 0.02, k % 2 ? RED : PLUM);
    for (const y of [0.52, 0.38]) addLantern(festival, [x - 0.09, y, z], 0.042);
}

// Small trees in bloom, in pots by the courtyard's gateways.
function addBlossoms({ pieces }: Festival, random: () => number): void {
    for (const gate of GATEWAYS) {
        for (const side of [-1, 1]) {
            const [x, , z] = placeIn(gate)([side * (GATE_HALF + 0.14), 0, -0.14]);
            const put = pieces.group(x, z);
            put(new CylinderGeometry(0.05, 0.036, 0.07, 7), '#2f6f8a', [0, 0.035, 0]);
            put(new CylinderGeometry(0.008, 0.014, 0.2, 4), '#4a3428', [0, 0.16, 0]);
            around(9, (angle, k) => {
                const out = 0.03 + random() * 0.05;
                const at = [
                    Math.sin(angle) * out,
                    0.2 + (k % 3) * 0.045,
                    Math.cos(angle) * out,
                ] as const;
                put(new IcosahedronGeometry(0.034, 0), k % 3 ? BLOSSOM : '#f0a3b8', at);
            });
        }
    }
}

export function dressForLunarNewYear(site: Site): Object3D {
    const { bulb, random, build } = createDecor(site, 61);
    const pieces = createPieces();
    const festival: Festival = { pieces, bulb };
    for (const gate of GATEWAYS) dressGateway(festival, gate);
    addArch(pieces);
    addArcadeLanterns(festival);
    addWishingWall(festival, random);
    dressBandstand(festival);
    addBlossoms(festival, random);
    STALLS.forEach((stall, k) => addStall(festival, stall, k));
    POLES.forEach((pole, k) => addPole(festival, pole, k));
    return new Group().add(pieces.build(site.uniforms), build());
}
