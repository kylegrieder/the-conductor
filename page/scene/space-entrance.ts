import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, type Mesh } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addPipe } from './boxes';
import { addBlockHouse } from './flat-roofs';
import type { Uniforms } from './materials';
import { circle } from './outline';
import { createPieces, type Pieces, type Put } from './pieces';
import { band, wedge } from './shapes';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];

const [WHITE, WALLS, SILVER, SIGN] = ['#f1efe8', '#eceae3', '#b9bec4', '#241f2a'];
const [LAVENDER, GLASS, TRIM] = ['#a9b9d8', '#cfe0e0', '#c9cbc8'];
const SOIL = '#8b8578';
const [LETTERS, COLUMN, PANE] = ['#ff9a52', '#fff0c8', '#8fc4f0'];
const DECK = 0.633;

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

// The curved roof that swoops down over the way in from Alien Pizza Planet.
const SWOOP = [
    [18.75, 1.3, -28.15],
    [18.3, 1.24, -27.85],
    [17.85, 1.1, -27.62],
    [17.4, 0.95, -27.5],
    [16.85, 0.86, -27.47],
] as const;

function addSwoop(put: Put): void {
    const line = (down: number, back: number) =>
        SWOOP.map(([x, y, z], i) => [x, y - down, z + back * (1 - i * 0.09)]);
    put(band(line(0, 0.75), line(0, 0)), WHITE, [0, 0, 0]);
    put(band(line(0, 0), line(0.12, 0)), WHITE, [0, 0, 0]);
    put(band(line(0.12, 0), line(0.12, 0.75)), TRIM, [0, 0, 0]);
    put(band(line(0.12, 0.75), line(0, 0.75)), WHITE, [0, 0, 0]);
}

// The covered way along the courtyard's western side.
const GALLERY: readonly Spot[] = [
    [15.05, -27.4],
    [15.2, -27],
    [13.95, -25.7],
    [14, -24.95],
    [13.75, -24.7],
    [13.45, -25.6],
    [13.38, -26],
];
const RAIL = [
    [15.35, -27.42],
    [16.2, -27.44],
    [16.95, -27.38],
    [17.55, -26.75],
    [17.55, -24.6],
] as const;

// The raised deck west of the way in, whose slanted windows face the plaza.
const BALCONY: readonly Spot[] = [
    [15.1, -28.32],
    [16.32, -28.38],
    [16.34, -28.02],
    [15.9, -27.65],
    [15.05, -27.75],
];
const PLANTER = { x: 16.42, z: -27.3 } as const;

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
    const at = [PLANTER.x, DECK + 0.05, PLANTER.z] as const;
    put(new CylinderGeometry(0.3, 0.27, 0.12, 16), WHITE, at);
    put(new CylinderGeometry(0.25, 0.25, 0.13, 16), SOIL, at);
}

function addCourtDetails(put: Put): void {
    addBlockHouse(put, {
        outline: GALLERY,
        high: 0.86,
        wall: WALLS,
        roof: LAVENDER,
        rim: WHITE,
    });
    for (const up of [0.05, 0.1]) {
        const line = RAIL.map(([x, z]) => [x, DECK + up, z] as const);
        addPipe(put, SILVER, line, 0.009, 4);
    }
    // A daylit gable over the long hall in the eastern wing
    put(wedge(0.7, 0.13, 2.9), GLASS, [19.05, 0.98, -24.15]);
}

export function addSpaceEntrance(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addPylon(pieces);
    addSwoop(put);
    addCourtDetails(put);
    addBalcony(put);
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
    ...[-1, 1].map((side) =>
        circle(
            PYLON.x + Math.cos(PYLON.turn) * side * 0.42,
            PYLON.z - Math.sin(PYLON.turn) * side * 0.42,
            0.1,
        ),
    ),
];
