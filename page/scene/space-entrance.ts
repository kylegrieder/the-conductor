import { BoxGeometry, ConeGeometry, TorusGeometry, type Mesh } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addPipe } from './boxes';
import { addBlockHouse } from './flat-roofs';
import type { Uniforms } from './materials';
import { circle } from './outline';
import { around, createPieces, type Pieces, type Put } from './pieces';
import { band } from './shapes';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];

const [WHITE, WALLS, SILVER, SIGN] = ['#f1efe8', '#eceae3', '#b9bec4', '#241f2a'];
const [LAVENDER, TRIM] = ['#8fa3c0', '#c9cbc8'];
const [LETTERS, COLUMN, PANE] = ['#ff9a52', '#fff0c8', '#8fc4f0'];

export const PYLON = { x: 17.6, z: -28.02, turn: Math.PI - 0.3 } as const;

// Two splayed legs hold up the ride's name, under three blades of different heights.
function addPylon(pieces: Pieces): void {
    const put = pieces.group(PYLON.x, PYLON.z, 1, { turn: PYLON.turn });
    for (const side of [-1, 1]) {
        addTimber(put, WHITE, [side * 0.42, 0, 0], [side * 0.08, 0.8, 0], 0.11, 0.12);
        put(new ConeGeometry(0.035, 1.9, 6), WHITE, [side * 0.85, 0.95, -0.1]);
    }
    put(new TorusGeometry(0.46, 0.025, 4, 24).rotateX(Math.PI / 2), SILVER, [0, 0.07, 0]);
    for (const [wide, high, y] of [
        [0.3, 0.08, 0.72],
        [0.5, 0.05, 0.785],
    ] as const) {
        put(new BoxGeometry(wide, high, 0.16), WHITE, [0, y, 0]);
    }
    put(new BoxGeometry(0.7, 0.24, 0.12), WHITE, [0, 0.93, 0]);
    put(new BoxGeometry(0.62, 0.19, 0.13), SIGN, [0, 0.935, 0]);
    for (const [x, high] of [
        [-0.07, 0.5],
        [0, 0.58],
        [0.07, 0.74],
    ] as const) {
        const spike = new BoxGeometry(0.05, high, 0.07);
        put(spike, WHITE, [x, 1.04 + high / 2, 0]);
    }
}

// The slim white ribbon that swoops from Alien Pizza Planet up to the track.
const SWOOP = [
    [19.8, 0.42, -29.48],
    [19.35, 0.5, -29.36],
    [18.9, 0.62, -29.12],
    [18.5, 0.78, -28.76],
    [18.25, 0.92, -28.45],
] as const;

function addSwoop(put: Put): void {
    const line = (down: number, back: number) =>
        SWOOP.map(([x, y, z]) => [x + back * 0.6, y - down, z + back]);
    put(band(line(0, 0.12), line(0, 0)), WHITE, [0, 0, 0]);
    put(band(line(0, 0), line(0.09, 0)), WHITE, [0, 0, 0]);
    put(band(line(0.09, 0), line(0.09, 0.12)), TRIM, [0, 0, 0]);
    put(band(line(0.09, 0.12), line(0, 0.12)), WHITE, [0, 0, 0]);
}

// The raised deck west of the way in, whose slanted windows face the plaza.
const BALCONY: readonly Spot[] = [
    [15.1, -28.32],
    [16.32, -28.38],
    [16.34, -28.02],
    [15.9, -27.65],
    [15.05, -27.75],
];

function addBalcony(put: Put): void {
    addBlockHouse(put, {
        outline: BALCONY,
        high: 0.66,
        wall: WALLS,
        roof: LAVENDER,
        rim: WHITE,
    });
    const rail = [
        [15.15, 0.78, -28.29],
        [16.28, 0.78, -28.34],
        [16.3, 0.78, -28.04],
    ] as const;
    addPipe(put, SILVER, rail, 0.009, 4);
}

// The white spire on three legs in front of the Star Trader.
const SPIRE = { x: 16.3, z: -30.05 } as const;

function addSpire(put: Put): void {
    around(3, (angle) => {
        const foot = [Math.sin(angle) * 0.24, 0, Math.cos(angle) * 0.24] as const;
        addTimber(put, WHITE, foot, [foot[0] * 0.2, 1.15, foot[2] * 0.2], 0.06, 0.09);
    });
    for (const [x, z, high] of [
        [0, 0, 2.1],
        [0.06, 0.03, 1.75],
        [-0.05, 0.04, 1.6],
    ] as const) {
        put(new ConeGeometry(0.045, high - 0.8, 5), WHITE, [x, 0.8 + (high - 0.8) / 2, z]);
    }
}

export function addSpaceEntrance(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addPylon(pieces);
    addSwoop(put);
    addBalcony(put);
    addSpire(pieces.group(SPIRE.x, SPIRE.z));
}

// What shines after dark, which only pieces that know their windows can do.
export function createSpaceLights(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    const words = { gap: 0.066, colour: LETTERS, height: 0.062, flat: true, glow: true } as const;
    addWords(pieces, { ...PYLON, out: 0.069 }, 'SPACE', { ...words, base: 0.945 });
    addWords(pieces, { ...PYLON, out: 0.069 }, 'MOUNTAIN', { ...words, base: 0.863 });
    const pylon = pieces.group(PYLON.x, PYLON.z, 1, { turn: PYLON.turn });
    pylon(new BoxGeometry(0.05, 0.6, 0.05), COLUMN, [0, 0.38, 0], undefined, WALL.neon);
    const put = pieces.group(0, 0);
    for (const x of [15.3, 15.52, 15.74, 15.96, 16.18]) {
        const lean = (pane: { rotation: { x: number } }) => {
            pane.rotation.x = -0.22;
        };
        put(
            new BoxGeometry(0.18, 0.42, 0.02),
            PANE,
            [x, 0.34, -28.39 - (x - 15.3) * 0.05],
            lean,
            WALL.neon,
        );
    }
    return pieces.build(uniforms);
}

export const spaceFootprints = (): readonly Flat[] => [
    BALCONY.flat(),
    circle(PYLON.x, PYLON.z, 0.1),
    circle(SPIRE.x, SPIRE.z, 0.22),
    ...[-1, 1].map((side) =>
        circle(
            PYLON.x + Math.cos(PYLON.turn) * side * 0.42,
            PYLON.z - Math.sin(PYLON.turn) * side * 0.42,
            0.1,
        ),
    ),
];
