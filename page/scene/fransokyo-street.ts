import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { wedge } from './shapes';
import { addTimber, alongLine, type Line, type Point } from './timber';

const [CREAM, RED, BLUE] = ['#f4e8cc', '#c82a24', '#2a62c0'];
const [BARN, ROOF, IRON, WOOD] = ['#9a2a22', '#8b9a9a', '#2a2a2a', '#6a5a48'];
const [WHITE_LAMP, ORANGE_LAMP, RED_LAMP] = ['#fff2d8', '#ff8a40', '#f03426'];

// The gate house crosses the street between two blocks, on the outline that the map gives it.
export const GATE_HOUSE = { x: -6.99, z: 34.94, turn: -0.956, wide: 1.14, deep: 0.36 } as const;
const [UNDER, EAVES] = [0.46, 0.92];
// The bakery's front, whose ground floor opens onto the square.
export const BAKERY = { x: -9.1, z: 36.25, turn: 0.6435 } as const;
export const BREAD_TOWER = { x: -8.75, z: 35.35, radius: 0.19, top: 1.62 } as const;
export const EMBLEM = { x: -8.02, z: 35.47, turn: 0.4 } as const;
export const CRANE = { x: -11.8, z: 35.9, turn: 0.75 } as const;
const SEA_WALL = { x: -10.25, z: 34.165, turn: -2.563, wide: 2 } as const;

// A tall drum banded in the bakery's colours, with a railed cap.
function addBreadTower(pieces: Pieces): void {
    const { x, z, radius, top } = BREAD_TOWER;
    const put = pieces.group(x, z, 1, { turn: BAKERY.turn });
    const drum = (low: number, high: number, colour: string, extra = 0) =>
        put(new CylinderGeometry(radius + extra, radius + extra, high - low, 16), colour, [
            0,
            (low + high) / 2,
            0,
        ]);
    drum(0.4, top, CREAM);
    drum(top - 0.68, top - 0.52, RED, 0.006);
    drum(top - 0.51, top - 0.35, BLUE, 0.006);
    drum(top - 0.08, top - 0.04, '#b8a888', 0.03);
    put(new CylinderGeometry(0.1, 0.1, 0.012, 12).rotateX(Math.PI / 2), RED, [
        0,
        top - 0.21,
        radius,
    ]);
    around(8, (angle) => {
        const at = radius + 0.02;
        const [px, pz] = [Math.sin(angle) * at, Math.cos(angle) * at];
        put(new BoxGeometry(0.01, 0.12, 0.01), IRON, [px, top + 0.01, pz]);
    });
    drum(top + 0.06, top + 0.072, IRON, 0.026);
    put(new CylinderGeometry(0.07, 0.07, 0.12, 8), '#b8a888', [0, top + 0.05, 0]);
    // The ladder up its side
    for (const side of [-0.025, 0.025])
        put(new BoxGeometry(0.008, 1.1, 0.008), IRON, [radius + 0.004, top - 0.57, side]);
}

function addBakeryFront(pieces: Pieces): void {
    const put = pieces.group(BAKERY.x, BAKERY.z, 1, { turn: BAKERY.turn });
    const [stripes, wide] = [14, 1.4];
    for (let i = 0; i < stripes; i++) {
        const at = ((i + 0.5) / stripes - 0.5) * wide;
        const awning = new BoxGeometry(wide / stripes, 0.012, 0.24);
        put(awning, i % 2 ? CREAM : RED, [at, 0.42, 0.1], (piece) => piece.rotateX(0.42));
    }
    addBox(put, RED, [-0.12, 0.7], [0.54, 0.71], [-0.02, 0.035]);
    const board = { ...BAKERY, across: 0.29, out: 0.042 };
    addWords(pieces, board, 'BAKERY TOUR', { gap: 0.069, base: 0.59, colour: CREAM });
}

// A dark red house on the upper floor, which the street passes under.
function addGateHouse(pieces: Pieces): void {
    const { x, z, turn, wide, deep } = GATE_HOUSE;
    const put = pieces.group(x, z, 1, { turn });
    const [half, front] = [wide / 2, deep / 2];
    addBox(put, BARN, [-half, half], [UNDER, EAVES], [-front, front], WALL.ribs);
    put(wedge(deep / 2 + 0.05, 0.13, wide).rotateY(Math.PI / 2), ROOF, [0, EAVES, 0]);
    for (const side of [-0.28, 0.28]) {
        addBox(put, CREAM, [side - 0.17, side + 0.17], [0.76, 0.88], [front, front + 0.015]);
        for (const pane of [-0.08, 0.08]) {
            const at = side + pane;
            addBox(put, '#39474a', [at - 0.07, at + 0.07], [0.775, 0.865], [front, front + 0.022]);
        }
    }
    addBox(put, IRON, [-0.5, 0.5], [0.545, 0.725], [front, front + 0.02]);
    addBox(put, '#fff6e0', [-0.485, 0.485], [0.56, 0.71], [front, front + 0.03]);
    const board = { x, z, turn, across: 0, out: front + 0.034 };
    addWords(pieces, board, 'SAN FRANSOKYO', { gap: 0.071, base: 0.59, colour: IRON });
    // A row of lamps on goosenecks below the board
    for (let i = 0; i < 6; i++) {
        const across = (i - 2.5) * 0.18;
        addBox(put, IRON, [across - 0.006, across + 0.006], [0.5, 0.512], [front, front + 0.07]);
        put(new SphereGeometry(0.02, 6, 4), '#ffe2a0', [across, 0.515, front + 0.07]);
    }
}

// How far each side of the street is from the gate house's middle, in front of it.
const STREET = [-0.32, 0.4] as const;
const sagging = (high: number, sag: number, z: number): Line =>
    Array.from({ length: 9 }, (_, i): Point => {
        const share = (i / 8) * 2 - 1;
        const x = STREET[0] + (STREET[1] - STREET[0]) * (i / 8);
        return [x, high - sag * (1 - share * share), z];
    });

function addWire(put: Put, line: Line): void {
    alongLine(line, (from, to) => addTimber(put, IRON, from, to, 0.006));
}

function addLantern(put: Put, [x, y, z]: Point, size: number, colour: string): void {
    const drop = size + 0.012;
    put(new SphereGeometry(size, 6, 4), colour, [x, y - drop, z], undefined, WALL.neon);
    put(new BoxGeometry(size * 0.8, 0.028, size * 0.8), IRON, [x, y - 0.012, z]);
}

// Paper lanterns and coloured bulbs on wires from one side of the street to the other.
function addStreetLanterns(pieces: Pieces): void {
    const { x, z, turn } = GATE_HOUSE;
    const put = pieces.group(x, z, 1, { turn });
    const papers = [WHITE_LAMP, ORANGE_LAMP, WHITE_LAMP, RED_LAMP, ORANGE_LAMP];
    // Rails from the gate house that the wires hang between
    for (const side of STREET) addTimber(put, IRON, [side, 0.875, 0.1], [side, 0.875, 1.3], 0.034);
    [0.57, 0.81, 1.05, 1.29].forEach((along, row) => {
        const line = sagging(0.86, 0.06, along);
        addWire(put, line);
        line.forEach((at, i) => {
            const paper = papers[(i + row * 2) % papers.length] ?? WHITE_LAMP;
            if (i % 2) addLantern(put, at, 0.045, paper);
        });
    });
    [0.69, 0.93, 1.17].forEach((along) => {
        const line = sagging(0.89, 0.04, along);
        addWire(put, line);
        line.slice(1, -1).forEach(([px, y, pz], i) => {
            const colour = ['#ffb020', '#30c8a0', '#ff5040'][i % 3] ?? '#ffb020';
            const bulb = new BoxGeometry(0.018, 0.028, 0.018);
            put(bulb, colour, [px, y - 0.014, pz], undefined, WALL.neon);
        });
    });
}

// The square's round lit sign, with something red and many-armed on it.
function addEmblem(pieces: Pieces): void {
    const put = pieces.group(EMBLEM.x, EMBLEM.z, 1, { turn: EMBLEM.turn });
    put(new CylinderGeometry(0.012, 0.016, 0.62, 6), IRON, [0, 0.31, 0]);
    const disc = (radius: number, deep: number) =>
        new CylinderGeometry(radius, radius, deep, 20).rotateX(Math.PI / 2);
    put(disc(0.145, 0.03), IRON, [0, 0.72, 0]);
    put(disc(0.13, 0.04), '#ffe8c0', [0, 0.72, 0]);
    const arms = '#e04028';
    put(new SphereGeometry(0.042, 8, 6), arms, [0, 0.745, 0.012]);
    for (const side of [-1, 1]) {
        for (const [out, down] of [
            [0.03, 0.075],
            [0.065, 0.055],
            [0.085, 0.015],
        ] as const) {
            const tip: Point = [side * out, 0.735 - down, 0.024];
            addTimber(put, arms, [0, 0.735, 0.024], tip, 0.014);
        }
    }
}

// Painted boards on a wall over the water, under a string of red lanterns.
function addSeaWall(pieces: Pieces): void {
    const { x, z, turn, wide } = SEA_WALL;
    const put = pieces.group(x, z, 1, { turn });
    const half = wide / 2;
    addBox(put, '#c9b890', [-half, half], [0.08, 0.44], [-0.02, 0.02], WALL.ribs);
    addBox(put, WOOD, [-half, half], [0.04, 0.08], [-0.05, 0.05]);
    const boards = ['#1f5f9e', '#1f5f9e', '#8e3038', '#2f7a50', '#f0ece0'];
    boards.forEach((colour, i) => {
        const at = (i - 2) * 0.38;
        addBox(put, '#efe8d8', [at - 0.17, at + 0.17], [0.1, 0.42], [0.02, 0.028]);
        addBox(put, colour, [at - 0.155, at + 0.155], [0.115, 0.405], [0.02, 0.035]);
    });
    for (let i = 0; i < 6; i++) {
        const at = (i / 5 - 0.5) * wide;
        put(new BoxGeometry(0.05, 0.1, 0.05), WOOD, [at, 0.01, 0]);
        put(new BoxGeometry(0.025, 0.62, 0.025), WOOD, [at, 0.35, 0.01]);
    }
    const line = Array.from({ length: 21 }, (_, i): Point => {
        const share = ((i % 4) / 4) * 2 - 1;
        return [(i / 20 - 0.5) * wide, 0.64 - 0.05 * (1 - share * share), 0.01];
    });
    addWire(put, line);
    line.forEach((at, i) => {
        if (i % 4) addLantern(put, at, 0.032, RED_LAMP);
    });
}

// A timber crane that holds a ball of cargo net over the water by the bridge.
function addCrane(pieces: Pieces): void {
    const put = pieces.group(CRANE.x, CRANE.z, 1, { turn: CRANE.turn });
    const [out, high] = [-0.72, 1];
    put(new CylinderGeometry(0.028, 0.036, 1.25, 7), WOOD, [0, 0.625, 0]);
    addTimber(put, WOOD, [0, 0.72, 0.03], [0, high, out], 0.035);
    addTimber(put, IRON, [0, 1.23, 0], [0, high, out], 0.008);
    addTimber(put, IRON, [0, high, out + 0.03], [0, 0.4, out + 0.03], 0.008);
    put(new SphereGeometry(0.15, 9, 7), '#2e2a26', [0, 0.28, out + 0.03]);
}

// A ribbed tank on a trestle, over the roofs nearest the bridge.
function addTank(pieces: Pieces): void {
    const put = pieces.group(-10.82, 35.66, 1, { turn: SEA_WALL.turn });
    for (const [px, pz] of [
        [-0.1, -0.1],
        [0.1, -0.1],
        [0.1, 0.1],
        [-0.1, 0.1],
    ] as const)
        put(new BoxGeometry(0.03, 0.32, 0.03), WOOD, [px, 0.62, pz]);
    put(new BoxGeometry(0.32, 0.03, 0.32), WOOD, [0, 0.78, 0]);
    put(new CylinderGeometry(0.15, 0.15, 0.22, 14), '#c9b890', [0, 0.9, 0], undefined, WALL.ribs);
    put(new ConeGeometry(0.17, 0.08, 14), ROOF, [0, 1.05, 0]);
}

export function addFransokyoStreet(pieces: Pieces): void {
    addBreadTower(pieces);
    addBakeryFront(pieces);
    addGateHouse(pieces);
    addStreetLanterns(pieces);
    addEmblem(pieces);
    addSeaWall(pieces);
    addCrane(pieces);
    addTank(pieces);
}

export const streetFootprints = (): readonly Flat[] => [
    circle(EMBLEM.x, EMBLEM.z, 0.05),
    circle(CRANE.x, CRANE.z, 0.06),
    placed(SEA_WALL, [
        [-SEA_WALL.wide / 2, -0.05],
        [SEA_WALL.wide / 2, -0.05],
        [SEA_WALL.wide / 2, 0.05],
        [-SEA_WALL.wide / 2, 0.05],
    ]),
];

// Guests walk under the gate house and its lanterns, but no tree may stand there.
export const streetRoofs = (): readonly Flat[] => [
    placed(GATE_HOUSE, [
        [-GATE_HOUSE.wide / 2, -GATE_HOUSE.deep / 2],
        [GATE_HOUSE.wide / 2, -GATE_HOUSE.deep / 2],
        [GATE_HOUSE.wide / 2, 1.3],
        [-GATE_HOUSE.wide / 2, 1.3],
    ]),
];
