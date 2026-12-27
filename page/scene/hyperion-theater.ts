import { CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addLetter } from './block-letters';
import { addBox, rectangle, type Span } from './boxes';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { addNeon } from './neon';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [STONE, SHADE, GOLD, ROOF] = ['#c4c0b6', '#a9a9ad', '#d9a83a', '#e9e8e2'];
const [SKY, CLOUD, TEAL] = ['#5b9be0', '#f8f8f4', '#a8d8d0'];

const BULBS = '#ffd36a';

const BLOCKS: readonly Block[] = [
    {
        outline: rectangle([19.08, 22.36], [13.66, 18.02]),
        high: 2.2,
        wall: '#d9c3a0',
        roof: ROOF,
        rim: '#b98a6a',
    },
    {
        outline: rectangle([22.34, 24.18], [14.2, 18]),
        high: 2.55,
        wall: '#d9c3a0',
        roof: ROOF,
        rim: '#b98a6a',
    },
    {
        outline: rectangle([19.33, 25.05], [13.03, 13.68]),
        high: 1,
        wall: '#cfb68f',
        roof: '#b9b6ae',
    },
    { outline: rectangle([24.1, 25.05], [13.66, 16.53]), high: 1.1, wall: '#cfb68f', roof: ROOF },
    { outline: rectangle([23, 24.53], [17.9, 18.6]), high: 0.8, wall: '#cfb68f', roof: ROOF },
    { outline: rectangle([19.08, 19.56], [18, 18.54]), high: 2.2, wall: '#d9c3a0', roof: ROOF },
];

// The painted wall that closes the boulevard, on the west side of the stage house.
export const SKY_WALL = { x: 19.05, from: 13.66, to: 18.54, high: 2.2 } as const;

const PUFFS = [
    [0, 0, 1, 0.16],
    [-0.24, 0.06, 0.38, 0.24],
    [0.04, 0.1, 0.42, 0.34],
    [0.29, 0.05, 0.32, 0.2],
] as const;

function addSky(put: Put): void {
    const { x, from, to, high } = SKY_WALL;
    addBox(put, SKY, [x - 0.03, x + 0.04], [0, high + 0.04], [from, to]);
    // Paler towards the ground, as the sky is
    addBox(put, '#a4cbe6', [x - 0.036, x], [0, 0.75], [from - 0.003, to + 0.003]);
    for (const [z, y, long] of [
        [14.2, 1.86, 0.8],
        [14.95, 1.42, 0.6],
        [15.75, 1.92, 0.95],
        [16.12, 1.22, 0.5],
        [16.85, 2.02, 0.6],
        [18.1, 1.86, 0.7],
        [18.15, 1.2, 0.6],
    ] as const) {
        // Round puffs that overlap along a flatter foot
        for (const [along, up, wide, tall] of PUFFS) {
            const puff = new CylinderGeometry(0.5, 0.5, 0.012, 12).rotateZ(Math.PI / 2);
            const at = [x - 0.036 - up * 0.02, y + up * long, z + along * long] as const;
            put(puff.scale(1, tall * long, wide * long), CLOUD, [...at]);
        }
    }
    // A painted street that narrows towards its far end
    for (const [z, wide, tall, colour] of [
        [15.72, 0.16, 0.62, '#d3b48c'],
        [15.86, 0.12, 0.46, '#c4a48a'],
        [16.42, 0.16, 0.7, '#c89a72'],
        [16.27, 0.13, 0.5, '#b9a08e'],
    ] as const) {
        addBox(put, colour, [x - 0.045, x], [0, tall], [z - wide / 2, z + wide / 2], WALL.grid);
    }
    addBox(put, '#8b8a88', [x - 0.05, x], [0, 0.2], [15.94, 16.2]);
}

// A blue-green corner shop and a stepped tower behind it, both only as deep as a stage flat.
function addNorthFlat(put: Put): void {
    addBox(put, '#e8dcbc', [18.5, 18.85], [0, 1.15], [14.5, 15.45], WALL.deco);
    addBox(put, '#e8dcbc', [18.52, 18.83], [1.15, 1.32], [14.7, 15.25]);
    addBox(put, '#e8dcbc', [18.55, 18.8], [1.32, 1.42], [14.82, 15.12]);
    addBox(put, TEAL, [18.16, 18.52], [0, 0.72], [14.42, 15.42], WALL.grid);
    addBox(put, '#a5d3cb', [18.13, 18.54], [0.7, 0.77], [14.4, 15.45]);
    addBox(put, '#3f6f68', [18.04, 18.17], [0.3, 0.33], [14.5, 15.35]);
    addBox(put, '#39474a', [18.145, 18.17], [0.04, 0.28], [14.55, 15.3]);
    addBox(put, TEAL, [18.3, 18.7], [0, 0.66], [15.4, 15.62], WALL.grid);
}

// The theatre's front, turned a little towards the boulevard.
export const FRONT = { x: 18.42, z: 17.05, turn: -1.25, half: 0.52, high: 2.4 } as const;

function addFront(put: Put): void {
    const { half, high } = FRONT;
    addBox(put, STONE, [-half, half], [0.42, high - 0.25], [-0.24, 0.04]);
    addBox(put, SHADE, [-half, half], [0, 0.42], [-0.24, -0.1]);
    // The tall round-headed niche, and columns in pairs beside it
    addBox(put, '#8f8d8a', [-0.2, 0.2], [0.6, 1.7], [0.03, 0.055]);
    put(
        new CylinderGeometry(0.2, 0.2, 0.025, 16, 1, false, 0, Math.PI)
            .rotateZ(Math.PI / 2)
            .rotateY(Math.PI / 2),
        '#8f8d8a',
        [0, 1.7, 0.043],
    );
    for (const x of [-0.45, -0.3, 0.3, 0.45]) {
        put(new CylinderGeometry(0.045, 0.05, 1.55, 8), '#d8d2c2', [x, 1.245, 0.07]);
        addBox(put, GOLD, [x - 0.06, x + 0.06], [1.99, 2.06], [0, 0.14]);
        addBox(put, STONE, [x - 0.055, x + 0.055], [2.06, 2.28], [-0.04, 0.12]);
        put(new SphereGeometry(0.045, 6, 4), SHADE, [x, 2.31, 0.04]);
        addBox(put, SHADE, [x - 0.06, x + 0.06], [0, 0.48], [-0.1, 0.1]);
    }
    addBox(put, STONE, [-0.26, 0.26], [2.13, 2.29], [-0.22, 0.06]);
    addBox(put, STONE, [-0.17, 0.17], [2.29, high], [-0.2, 0.05]);
    addBox(put, GOLD, [-0.19, 0.19], [high - 0.03, high + 0.02], [-0.22, 0.07]);
    // The gold marquee over the doors, tied back to the wall, and the upright sign on top of it
    addBox(put, GOLD, [-0.54, 0.54], [0.44, 0.64], [0, 0.36]);
    addBox(put, '#f6f0dc', [-0.48, 0.48], [0.465, 0.55], [0.3, 0.372], WALL.glass);
    for (const y of [0.425, 0.635]) addBox(put, GOLD, [-0.56, 0.56], [y, y + 0.025], [-0.02, 0.38]);
    for (const y of [0.437, 0.648])
        addNeon(put, BULBS, [
            [-0.565, y, 0],
            [-0.565, y, 0.385],
            [0.565, y, 0.385],
            [0.565, y, 0],
        ]);
    for (const x of [-0.4, 0.4]) addTimber(put, GOLD, [x, 0.65, 0.32], [x, 0.9, 0.03], 0.014);
    addBox(put, '#a89a5a', [-0.035, 0.035], [0.65, 1.94], [0.05, 0.29]);
    addNeon(put, BULBS, [
        [0, 0.66, 0.294],
        [0, 1.944, 0.294],
        [0, 1.944, 0.05],
    ]);
    for (const x of [-0.17, 0.17])
        addBox(put, '#7a5a34', [x - 0.09, x + 0.09], [0.02, 0.3], [-0.11, -0.085]);
}

// The low arcade south of the front, which hides the foot of the painted wall.
function addWing(put: Put): void {
    addBox(put, STONE, [18.12, 18.5], [0, 0.58], [17.62, 18.4], WALL.arcade);
    addBox(put, '#f0e4c6', [18.09, 18.53], [0.56, 0.62], [17.6, 18.43]);
    addBox(put, STONE, [18.14, 18.24], [0.6, 0.74], [17.85, 18.2]);
    addBox(put, '#b0302e', [18, 18.13], [0.36, 0.385], [17.66, 18.38]);
}

const CANOPY = { across: [19.56, 22.62], along: [18, 18.56], y: 0.46 } as const;
const CANOPY_POSTS = [19.8, 20.7, 21.6, 22.5].map((x) => [x, 18.5] as const);

function addCanopy(put: Put): void {
    const { across, along, y } = CANOPY;
    addBox(put, '#3e8c9c', across, [y, y + 0.045], along);
    for (const [x, z] of CANOPY_POSTS) {
        addBox(put, '#e4e4e0', [x - 0.02, x + 0.02], [0, y], [z - 0.02, z + 0.02]);
        addTimber(put, '#e4e4e0', [x, y + 0.04, z], [x, 0.86, 18.01], 0.02);
    }
    for (const x of [19.9, 20.6, 21.3, 22]) {
        addBox(put, '#c9c6bc', [x - 0.03, x + 0.27], [0.8, 0.85], [18, 18.05]);
    }
}

// The theatre's name, read up the boulevard from the marquee and from either side of the blade.
function addNames(pieces: Pieces): void {
    const { x, z, turn } = FRONT;
    const [ahead, aside] = [Math.sin(turn), Math.cos(turn)];
    const at = (across: number, out: number) =>
        [x + aside * across + ahead * out, z - ahead * across + aside * out] as const;
    const look = { colour: '#ff5a34', glow: true } as const;
    [...'HYPERION'].forEach((letter, i) => {
        const [px, pz] = at((i - 3.5) * 0.105, 0.39);
        const put = pieces.group(px, pz, 1, { turn });
        addLetter(put, letter, 0.56, { ...look, height: 0.085, thick: 0.02 });
        for (const side of [-1, 1]) {
            const [bx, bz] = at(side * 0.036, 0.17);
            const upright = pieces.group(bx, bz, 1, { turn: turn + (side * Math.PI) / 2 });
            addLetter(upright, letter, 1.77 - i * 0.145, { ...look, height: 0.115, thick: 0.023 });
        }
    });
}

export function addHyperionTheater(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const block of BLOCKS) addBlockHouse(put, block);
    for (const z of [14.7, 15.3, 15.9, 16.5]) {
        for (const x of [22.95, 23.3])
            addBox(put, '#f4f4f0', [x - 0.13, x + 0.13], [2.54, 2.6], [z - 0.2, z + 0.2]);
    }
    addSky(put);
    addNorthFlat(put);
    addFront(pieces.group(FRONT.x, FRONT.z, 1, { turn: FRONT.turn }));
    addNames(pieces);
    addWing(put);
    addCanopy(put);
}

const box = (across: Span, along: Span): Flat => flatOf(rectangle(across, along));

export const hyperionTheaterFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    box([SKY_WALL.x - 0.06, SKY_WALL.x + 0.05], [SKY_WALL.from, SKY_WALL.to]),
    box([18.12, 18.87], [14.38, 15.47]),
    box([18.28, 18.72], [15.4, 15.64]),
    placed(FRONT, rectangle([-0.55, 0.55], [-0.25, 0.12])),
    box([18.08, 18.54], [17.59, 18.44]),
    ...CANOPY_POSTS.map(([x, z]) => box([x - 0.03, x + 0.03], [z - 0.03, z + 0.03])),
];
export const hyperionTheaterRoofs = (): readonly Flat[] => [
    placed(FRONT, rectangle([-0.57, 0.57], [0, 0.4])),
    box(CANOPY.across, CANOPY.along),
    box([18, 18.2], [14.45, 15.4]),
];
