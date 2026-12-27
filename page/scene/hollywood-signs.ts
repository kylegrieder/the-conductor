import { CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addLetter } from './block-letters';
import { addBox, rectangle, type Span } from './boxes';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { addNeon } from './neon';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [STONE, PALE, GREEN, GOLD] = ['#c9a88c', '#dcc4a8', '#3f7a68', '#c9a24a'];
const [BLUE, RED, AMBER] = ['#2e3f9e', '#ff3a34', '#ffb347'];
const [PERIWINKLE, PURPLE, TAN, YELLOW] = ['#5f6fb8', '#a64dff', '#c98a50', '#ffd24a'];

// Letters one above another, read from the top.
function addUpright(put: Put, word: string, top: number, height: number, colour: string): void {
    [...word].forEach((letter, i) => {
        const base = top - (i + 1) * height * 1.22;
        addLetter(put, letter, base, { colour, height, thick: height * 0.2, glow: true });
    });
}

// The tall fluted block at the west end of the boulevard's north side.
const DECO: Span = [4.92, 6.46];
const DECO_FRONT = 15.24;
const DECO_BLOCKS: readonly Block[] = [
    {
        outline: rectangle(DECO, [14.14, DECO_FRONT]),
        high: 1.02,
        wall: STONE,
        roof: '#b9b3a6',
        rim: PALE,
    },
];
const BLADE = { x: 5.69, out: 0.2 } as const;

function addDecoBlock(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    DECO_BLOCKS.forEach((block) => addBlockHouse(put, block));
    const front = DECO_FRONT;
    const bay = (DECO[1] - DECO[0]) / 8;
    for (let i = 0; i <= 8; i++) {
        const x = DECO[0] + 0.02 + (i * (DECO[1] - DECO[0] - 0.04)) / 8;
        addBox(put, PALE, [x - 0.022, x + 0.022], [0, 1.1], [front - 0.03, front + 0.035]);
        if (i === 8) continue;
        const pane: Span = [x + 0.03, x + bay - 0.035];
        addBox(put, '#39474a', pane, [0.05, 0.31], [front - 0.02, front + 0.008]);
        for (const y of [0.44, 0.7])
            addBox(put, '#33505c', pane, [y, y + 0.17], [front - 0.02, front + 0.008]);
        for (const y of [0.62, 0.88])
            addBox(put, GREEN, pane, [y, y + 0.07], [front - 0.02, front + 0.014]);
    }
    for (const side of [DECO[0] + 0.32, DECO[1] - 0.32]) {
        addBox(put, GREEN, [side - 0.3, side + 0.3], [0.35, 0.39], [front - 0.02, front + 0.17]);
        addBox(put, GOLD, [side - 0.06, side + 0.06], [0.385, 0.45], [front + 0.14, front + 0.165]);
    }
    // The stepped tower over its middle, with a green cap
    const { x, out } = BLADE;
    for (const [half, low, high] of [
        [0.24, 1, 1.3],
        [0.17, 1.3, 1.44],
    ] as const)
        addBox(put, STONE, [x - half, x + half], [low, high], [front - 0.42, front + 0.02]);
    addBox(put, GREEN, [x - 0.19, x + 0.19], [1.43, 1.49], [front - 0.4, front + 0.03]);
    // The red blade, whose name is read from both ends of the street
    addBox(put, '#c02a28', [x - 0.025, x + 0.025], [0.46, 1.6], [front, front + out]);
    addBox(put, GOLD, [x - 0.035, x + 0.035], [1.59, 1.63], [front - 0.02, front + out + 0.01]);
    const edge = front + out + 0.004;
    addNeon(put, RED, [
        [x, 0.45, front + 0.02],
        [x, 0.45, edge],
        [x, 1.6, edge],
    ]);
    for (const side of [-1, 1])
        addUpright(
            pieces.group(x + side * 0.027, front + 0.105, 1, { turn: (side * Math.PI) / 2 }),
            'HOLLYWOOD',
            1.575,
            0.096,
            '#fff0e2',
        );
}

export const THEATER = { x: 6.75, z: 17.55 } as const;

// The theatre's rounded front in cream and blue, with its red blade, marquee and radio mast.
function addStreamlined(put: Put): void {
    const { x, z } = THEATER;
    const drum = (low: number, high: number, radius: number, colour: string, pattern?: number) =>
        put(
            new CylinderGeometry(radius, radius, high - low, 20),
            colour,
            [x, (low + high) / 2, z],
            undefined,
            pattern,
        );
    const tube = (y: number, radius: number, colour: string) =>
        put(
            new TorusGeometry(radius, 0.011, 4, 28).rotateX(Math.PI / 2),
            colour,
            [x, y, z],
            undefined,
            WALL.neon,
        );
    drum(0, 0.3, 0.52, '#cbbd98');
    drum(0.3, 0.33, 0.7, BLUE);
    drum(0.33, 0.45, 0.68, '#f6f2e4', WALL.glass);
    drum(0.45, 0.48, 0.7, BLUE);
    drum(0.48, 0.98, 0.56, '#ede3c4');
    drum(0.98, 1.05, 0.6, BLUE);
    tube(0.315, 0.705, RED);
    tube(0.465, 0.705, AMBER);
    tube(1.015, 0.605, RED);
    for (const y of [0.58, 0.7, 0.82]) {
        drum(y, y + 0.045, 0.568, BLUE);
        addBox(put, BLUE, [4.7, 6.2], [y, y + 0.045], [17.58, 17.672]);
    }
    addNeon(put, AMBER, [
        [4.7, 0.722, 17.576],
        [6.2, 0.722, 17.576],
    ]);
    addBox(put, '#a83a30', [x - 0.045, x + 0.045], [0.9, 1.72], [17.02, 17.6]);
    for (const [y, half] of [
        [0.9, 0.075],
        [1.3, 0.065],
        [1.7, 0.075],
    ] as const)
        addBox(put, GOLD, [x - half, x + half], [y, y + 0.03], [17, 17.62]);
    for (const side of [-1, 1])
        for (const at of [17.08, 17.3, 17.52])
            addNeon(put, RED, [
                [x + side * 0.05, 0.95, at],
                [x + side * 0.05, 1.68, at],
            ]);
    for (const dx of [-0.24, 0, 0.24])
        addBox(put, '#39474a', [x + dx - 0.08, x + dx + 0.08], [0.02, 0.26], [17, 17.12]);
    addRadioMast(put);
}

function addRadioMast(put: Put): void {
    const { x } = THEATER;
    const legs = [
        [-1, -1],
        [1, -1],
        [0, 1],
    ] as const;
    const at = ([ax, az]: readonly [number, number], y: number, half: number) =>
        [x + ax * half, y, 17.95 + az * half] as const;
    for (const [i, leg] of legs.entries()) {
        const next = legs[(i + 1) % 3] ?? leg;
        addTimber(put, '#a83a30', at(leg, 1.08, 0.07), at(leg, 2, 0.012), 0.014);
        for (const [y, half] of [
            [1.3, 0.056],
            [1.55, 0.04],
            [1.78, 0.026],
        ] as const)
            addTimber(put, '#a83a30', at(leg, y, half), at(next, y, half), 0.01);
    }
}

const BAYS = [11.95, 13.17] as const;
const [BAY_LOW, BAY_HIGH] = [0.52, 1.2];

// Two bowed walls of glass, whose panes each glow in a colour of their own after dark.
function addGlassBays(put: Put): void {
    const [radius, middle, facets, spread] = [0.8, 17.93, 6, 0.72];
    for (const x of BAYS) {
        const on = (angle: number, out = 0) =>
            [
                x + Math.sin(angle) * (radius + out),
                middle - Math.cos(angle) * (radius + out),
            ] as const;
        const angleOf = (i: number) => (i / facets - 0.5) * 2 * spread;
        for (let i = 0; i < facets; i++) {
            const [a, b] = [on(angleOf(i)), on(angleOf(i + 1))];
            const y = (BAY_LOW + BAY_HIGH) / 2;
            const tall = BAY_HIGH - BAY_LOW;
            addTimber(put, '#7fb0c0', [a[0], y, a[1]], [b[0], y, b[1]], 0.07, tall, WALL.panels);
            for (const at of [BAY_LOW, 0.755, 0.985, BAY_HIGH]) {
                const [c, d] = [on(angleOf(i), 0.04), on(angleOf(i + 1), 0.04)];
                addTimber(put, PERIWINKLE, [c[0], at, c[1]], [d[0], at, d[1]], 0.03, 0.035);
            }
        }
        for (let i = 0; i <= facets; i++) {
            const [px, pz] = on(angleOf(i), 0.035);
            const mullion: Span = [BAY_LOW - 0.015, BAY_HIGH + 0.02];
            addBox(put, PERIWINKLE, [px - 0.018, px + 0.018], mullion, [pz - 0.02, pz + 0.02]);
        }
    }
}

const FIN = { x: 12.56, top: 2 } as const;

// The way in to the animation building: glass bays over a white canopy, cut by a tall sign.
function addAnimationDoor(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#6f7f86', [11.38, 13.74], [0, 0.42], [17.3, 17.6]);
    addBox(put, '#cdb48c', [11.38, 13.74], [0.42, 1.24], [17.36, 17.6]);
    for (const [x, reach, y] of [
        [11.75, 0.3, 0.44],
        [12.2, 0.42, 0.41],
        [12.65, 0.36, 0.44],
        [13.1, 0.3, 0.41],
        [13.5, 0.38, 0.44],
    ] as const) {
        const front = 17.4 - reach;
        addBox(put, '#eef0ee', [x - 0.23, x + 0.23], [y, y + 0.05], [front, 17.45]);
        addNeon(put, PURPLE, [
            [x - 0.23, y + 0.025, front - 0.006],
            [x + 0.23, y + 0.025, front - 0.006],
        ]);
        addBox(put, '#b9c4c6', [x - 0.012, x + 0.012], [0, y + 0.01], [front + 0.04, front + 0.07]);
    }
    addGlassBays(put);
    const { x, top } = FIN;
    addBox(put, '#4d62a8', [x - 0.04, x + 0.04], [0.46, top], [17.08, 17.606]);
    for (let y = 0.593; y < top - 0.05; y += 0.1525)
        addBox(put, TAN, [x - 0.055, x + 0.055], [y, y + 0.022], [17.06, 17.612]);
    addBox(put, '#eef0ee', [x - 0.07, x + 0.07], [top, top + 0.05], [17.04, 17.6]);
    addTimber(put, '#eef0ee', [x, top, 17.3], [x, top + 0.34, 17.3], 0.02);
    for (const side of [-1, 1])
        addUpright(
            pieces.group(x + side * 0.044, 17.22, 1, { turn: (side * Math.PI) / 2 }),
            'ANIMATION',
            top - 0.01,
            0.125,
            YELLOW,
        );
}

export function addHollywoodSigns(pieces: Pieces): void {
    addDecoBlock(pieces);
    addStreamlined(pieces.group(0, 0));
    addAnimationDoor(pieces);
}

export const signFootprints = (): readonly Flat[] => [
    ...DECO_BLOCKS.map(({ outline }) => flatOf(outline)),
    flatOf(rectangle(DECO, [DECO_FRONT - 0.05, DECO_FRONT + 0.04])),
];
export const signRoofs = (): readonly Flat[] => [
    flatOf(rectangle([DECO[0], DECO[1]], [DECO_FRONT, DECO_FRONT + 0.21])),
    flatOf(rectangle([FIN.x - 0.08, FIN.x + 0.08], [17, 17.6])),
];
