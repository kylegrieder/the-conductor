import { CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle, type Span } from './boxes';
import { addRailing } from './front-details';
import { addNeon } from './neon';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { prism } from './shapes';
import { addTimber } from './timber';

// Its balcony faces the round plaza in the north-west.
export const HEADQUARTERS = { x: 12.835, z: 28.91, turn: -2.415 } as const;
export const BALCONY = { half: 1, floor: 0.57, under: 0.5, front: 0.32 } as const;
export const ROOF_DECK = 1.16;

const [GREY, PALE, GLASS, DARK] = ['#6e747c', '#c9c9c6', '#1f4a70', '#33383f'];
const [WHITE, BLUE] = ['#eceeee', '#2f5fae'];

const HALLS: readonly (readonly [Span, Span, number, string])[] = [
    [[-0.92, 0.92], [-1.78, -0.02], 0.52, PALE],
    [[0.42, 0.98], [-2.4, -1.7], 0.86, PALE],
    [[0.42, 0.98], [-3.05, -2.38], 0.6, PALE],
    [[-3.3, -0.88], [-1.05, -0.36], 0.7, '#d9dad8'],
    [[-3.3, -2.42], [-0.4, -0.04], 0.7, '#d9dad8'],
];
const PIERS = [-0.86, -0.4, 0.4, 0.86] as const;

function addFloors(put: Put): void {
    for (const [across, along, high, wall] of HALLS) {
        addBox(put, wall, across, [0, high], along);
        const [w, e] = [across[0] + 0.03, across[1] - 0.03];
        addBox(put, '#e6e7e5', [w, e], [high, high + 0.015], [along[0] + 0.03, along[1] - 0.03]);
    }
    for (let x = -3.2; x < -1; x += 0.2) {
        addBox(
            put,
            '#c4c7c6',
            [x - 0.012, x + 0.012],
            [0.7, 0.728],
            [-1.03, x < -2.45 ? -0.07 : -0.39],
        );
    }
    addBox(put, DARK, [-0.34, 0.34], [0, 0.36], [-0.06, 0]);
    addBox(put, GLASS, [-0.3, 0.3], [0.02, 0.33], [-0.02, 0.012]);
    for (const x of [-0.63, 0.63]) {
        for (let y = 0.1; y < 0.44; y += 0.08)
            addBox(put, DARK, [x - 0.17, x + 0.17], [y, y + 0.04], [-0.05, 0.004]);
    }
    addBox(put, GREY, [-0.86, 0.9], [0.52, 1.02], [-1.76, -0.16]);
    addBox(put, GLASS, [-0.78, 0.3], [0.58, 0.98], [-0.18, -0.13]);
    for (let y = 0.62; y < 0.98; y += 0.07)
        addBox(put, DARK, [0.34, 0.84], [y, y + 0.035], [-0.18, -0.125]);
    for (const x of [-0.6, -0.42, 0.12])
        addBox(put, GREY, [x - 0.008, x + 0.008], [0.58, 0.98], [-0.14, -0.12]);
}

function addBalcony(put: Put): void {
    const { half, floor, under, front } = BALCONY;
    addBox(put, GREY, [-half, half], [under, floor], [-0.3, front]);
    addRailing(put, WHITE, [0, floor, front - 0.02], half * 2 - 0.04);
    for (const side of [-1, 1]) {
        const x = side * (half - 0.02);
        for (const y of [0.02, 0.12])
            addBox(
                put,
                WHITE,
                [x - 0.007, x + 0.007],
                [floor + y - 0.007, floor + y + 0.007],
                [-0.28, front],
            );
        // Slanting frames that carry the roof out over the balcony
        addTimber(
            put,
            PALE,
            [side * 0.9, floor - 0.02, -0.2],
            [side * 0.96, 1.04, 0.16],
            0.08,
            0.12,
        );
    }
    for (const x of PIERS) addTimber(put, PALE, [x, 0, 0.12], [x, under + 0.02, 0.26], 0.07, 0.06);
}

// A dark, broad-winged craft with its nose out over the plaza.
function addJet(put: Put): void {
    const y = ROOF_DECK + 0.13;
    const [body, wing, edge] = ['#43536a', '#566a84', '#9db0c4'];
    const tube = (front: number, back: number, long: number) =>
        new CylinderGeometry(front, back, long, 8).rotateX(Math.PI / 2).scale(1.5, 1, 1);
    put(tube(0.09, 0.1, 0.8), body, [0, y, -0.6]);
    put(tube(0.02, 0.09, 0.66), body, [0, y, 0.12]);
    put(tube(0.045, 0.06, 0.26), GLASS, [0, y + 0.055, -0.02]);
    for (const side of [-1, 1]) {
        const sweep = [
            [0, -0.2],
            [side * 0.4, -0.5],
            [side * 0.95, -0.72],
            [side * 0.95, -0.9],
            [side * 0.4, -1.08],
            [0, -1.08],
        ] as const;
        put(prism(sweep, [y - 0.03, y + 0.02]), wing, [0, 0, 0]);
        addTimber(put, edge, [side * 0.4, y, -0.5], [side * 0.95, y, -0.72], 0.03);
        put(tube(0.06, 0.07, 0.5), body, [side * 0.27, y + 0.02, -0.86]);
        addTimber(put, wing, [side * 0.3, y, -1.02], [side * 0.44, y + 0.24, -1.16], 0.02, 0.16);
        const leg: Span = [side * 0.16 - 0.012, side * 0.16 + 0.012];
        addBox(put, DARK, leg, [ROOF_DECK - 0.01, y - 0.02], [-0.82, -0.78]);
    }
    addBox(put, DARK, [-0.012, 0.012], [ROOF_DECK - 0.01, y - 0.04], [-0.24, -0.2]);
}

// A plain bright ring over the edge of the roof in place of the emblem, with an arrowhead in it.
function addRoofEmblem(put: Put): void {
    const [x, y, z] = [-0.5, 0.97, 0.275];
    const disc = new CylinderGeometry(0.19, 0.19, 0.12, 24).rotateX(Math.PI / 2);
    put(disc, '#8f9aa3', [x, y, z - 0.05]);
    put(new TorusGeometry(0.185, 0.028, 6, 24), WHITE, [x, y, z], undefined, WALL.neon);
    const arrowhead = [
        [x - 0.115, y + 0.015, z + 0.01],
        [x + 0.09, y + 0.095, z + 0.01],
        [x + 0.01, y - 0.115, z + 0.01],
    ] as const;
    addNeon(put, WHITE, arrowhead, 0.034);
}

function addRoof(put: Put): void {
    // Its sides slant outwards as they rise, and its front leans over the balcony
    const slab = [
        [-1.04, -1.02],
        [1.04, -1.02],
        [1.04, 0.92],
        [0.3, 1.04],
        [-1.04, 1.04],
    ] as const;
    put(prism(slab, [0.94, 1.12], 0.9), PALE, [0, 0, -0.8]);
    put(prism(slab, [0.86, 0.95], 0.94), DARK, [0, 0, -0.8]);
    addNeon(
        put,
        '#2f7bff',
        [
            [-0.96, 0.9, 0.2],
            [0.26, 0.9, 0.2],
        ],
        0.024,
    );
    addRoofEmblem(put);
    // The slanting panels that carry the front of the roof
    addTimber(put, PALE, [0.36, 0.56, -0.1], [0.88, 0.98, 0.02], 0.1, 0.14);
    addTimber(put, PALE, [-0.9, 0.98, 0.02], [-0.5, 0.56, -0.1], 0.1, 0.1);
    addBox(put, DARK, [-0.66, 0.66], [1.11, ROOF_DECK], [-1.3, 0.05]);
    for (const [x, z] of [
        [-0.8, -1.55],
        [0, -1.58],
        [0.7, -1.5],
    ] as const) {
        addBox(put, '#aeb4b6', [x - 0.16, x + 0.16], [1.11, 1.22], [z - 0.12, z + 0.12]);
    }
    for (const side of [-1, 1]) {
        const x = side * 0.64;
        for (const y of [0.06, 0.12])
            addBox(
                put,
                WHITE,
                [x - 0.006, x + 0.006],
                [ROOF_DECK + y - 0.006, ROOF_DECK + y + 0.006],
                [-1.28, 0.03],
            );
        for (const z of [-1.28, -0.84, -0.4, 0.03])
            addBox(
                put,
                WHITE,
                [x - 0.008, x + 0.008],
                [ROOF_DECK - 0.01, ROOF_DECK + 0.126],
                [z - 0.008, z + 0.008],
            );
    }
}

// The blue boards round the building site, from headquarters down to its south.
const BOARDS = [
    [12.5, 30.02],
    [11.75, 30.95],
    [11.28, 32.3],
    [12.24, 34.02],
    [12.05, 34.35],
] as const;
const BOARD_HEIGHT = 0.45;

const lengths = BOARDS.slice(1).flatMap((to, i) => {
    const from = BOARDS[i];
    return from ? [{ from, to }] : [];
});

function addBoards(put: Put): void {
    const y = BOARD_HEIGHT / 2;
    for (const { from, to } of lengths) {
        addTimber(put, BLUE, [from[0], y, from[1]], [to[0], y, to[1]], 0.03, BOARD_HEIGHT);
        for (const at of [0.12, 0.33])
            addTimber(put, '#8fb4e4', [from[0], at, from[1]], [to[0], at, to[1]], 0.036, 0.018);
        addBox(
            put,
            BLUE,
            [to[0] - 0.025, to[0] + 0.025],
            [0, BOARD_HEIGHT + 0.02],
            [to[1] - 0.025, to[1] + 0.025],
        );
    }
}

export function addHeadquarters(pieces: Pieces): void {
    const { x, z, turn } = HEADQUARTERS;
    const put = pieces.group(x, z, 1, { turn });
    addFloors(put);
    addBalcony(put);
    addRoof(put);
    addJet(put);
    addBoards(pieces.group(0, 0));
}

const spot = (across: Span, along: Span): Flat => placed(HEADQUARTERS, rectangle(across, along));

export const headquartersFootprints = (): readonly Flat[] => [
    ...HALLS.map(([across, along]) => spot(across, along)),
    ...PIERS.map((x) => spot([x - 0.045, x + 0.045], [-0.02, 0.31])),
    ...lengths.map(({ from: [ax, az], to: [bx, bz] }): Flat => {
        const long = Math.hypot(bx - ax, bz - az);
        const [sx, sz] = [((bz - az) / long) * 0.025, (-(bx - ax) / long) * 0.025];
        return [ax + sx, az + sz, bx + sx, bz + sz, bx - sx, bz - sz, ax - sx, az - sz];
    }),
];
export const headquartersRoofs = (): readonly Flat[] => [spot([-1.04, 1.04], [-1.82, 0.47])];
