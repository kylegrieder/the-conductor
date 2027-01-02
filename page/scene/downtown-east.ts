import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import { addFront, alongWall, boxFootprint, GLASS, type Front, type Spot } from './downtown-fronts';
import { addCourtyard } from './downtown-roofs';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { circle, placed, points } from './outline';
import { around, type Pieces } from './pieces';
import { trellisCover } from './roof-units';
import { band, slopes, wedge } from './shapes';

const [STUCCO, FLUTE, TAN, RUST] = ['#ddd7c8', '#c9c0ab', '#cfc7b4', '#a5392f'];
const [BLACK, TIMBER, BRONZE, WHITE] = ['#2b2c2f', '#a8713f', '#6b5436', '#ece9e1'];

// The corners of an outline written as one run of numbers, as the map's own are.
const spots = (outline: Flat) => points(outline).map(({ x, y }): Spot => [x, y]);

const CRESCENT = spots([
    -36.5, -1.7, -35.9, -1.6, -35.3, -1.1, -34.8, -0.4, -34.3, -0.6, -34.2, -0.2, -33.22, -2.12,
    -34.1, -2.6, -34.2, -2.3, -36.4, -3.3, -38, -2.9, -37.7, -2, -37.5, -2.1, -37.3, -1.6, -36.9,
    -1.7,
]);
// The shops' lower eastern end, with a terrace for a roof.
const TERRACE = spots([-34.2, -0.2, -33.2, 0.3, -32.2, -1.6, -33.22, -2.12]);
const PASEO = spots([
    -38.9, 0.4, -40.4, 0.5, -40.3, 3.6, -36, 3.5, -36, 4, -34.6, 4, -34.7, 2.3, -35.4, 2.2, -36,
    2.3, -37.2, 2.2, -38, 1.5, -38.3, 0.8, -38.3, 0.4,
]);
const PASEO_EAST = spots([-34.68, 2.4, -34.6, 5.3, -32.9, 5.3, -33, 4, -34.4, 2.8]);
const PASEO_SHED = spots([-35.3, 4, -35.3, 5.7, -34.6, 5.7, -34.6, 4]);
const SPLITSVILLE = spots([
    -37, -8.2, -36.7, -7.2, -37, -3.7, -33.8, -4.5, -34.3, -6.1, -34.5, -6.1, -35.1, -8.3, -35.5,
    -8.4, -35.6, -8.6,
]);
// Three roofs in steps, and the strip behind them where the machines stand.
const LANES = [
    [1.08, spots([-38.3, -6.83, -40.3, -6.4, -40.2, -5.6, -38.1, -6.1])],
    [1.25, spots([-38.1, -6.1, -40.2, -5.6, -39.9, -4.2, -37.7, -4.8])],
    [1.17, spots([-37.7, -4.8, -39.9, -4.2, -39.4, -2.8, -37.3, -3.39])],
    [1.1, spots([-36.8, -7.15, -38.3, -6.83, -37.7, -4.8, -37.3, -3.39, -37.02, -3.47])],
] as const;
const PATIO: readonly Spot[] = [
    [-38.9, -2.7],
    [-38, -2.9],
    [-37.8, -2.1],
    [-38.6, -1.9],
];

const BLOCKS: readonly Block[] = [
    { outline: CRESCENT, high: 1.3, wall: STUCCO, roof: TAN, windows: WALL.deco, rim: FLUTE },
    { outline: TERRACE, high: 0.64, wall: STUCCO, roof: '#8d8478', rim: BLACK },
    { outline: PASEO, high: 1.22, wall: STUCCO, roof: '#d8d4c9', windows: WALL.deco, rim: FLUTE },
    { outline: SPLITSVILLE, high: 1.6, wall: '#d6d2c6', roof: WHITE, rim: '#bdb8aa' },
    { outline: PASEO_EAST, high: 1.08, wall: '#dcc583', roof: WHITE, rim: TIMBER },
    { outline: PASEO_SHED, high: 0.92, wall: STUCCO, roof: '#a7a294', rim: FLUTE },
    ...LANES.map(([high, outline], i) => ({
        ...{ outline, high, wall: '#d5d1c8', roof: i < 3 ? WHITE : '#d9d3c4', rim: '#f3f1ec' },
    })),
    { outline: PATIO, from: 0.52, high: 0.57, wall: BLACK, roof: '#4b4d50' },
];

const FRONTS: readonly Front[] = [
    // The curved shops north of the ring, under one black awning
    ...(
        [
            [
                [-34.8, -0.4],
                [-35.3, -1.1],
            ],
            [
                [-35.3, -1.1],
                [-35.9, -1.6],
            ],
            [
                [-35.9, -1.6],
                [-36.5, -1.7],
            ],
        ] as const
    ).map(([to, from]): Front => ({ from, to, posts: FLUTE, shade: BLACK, upper: [0.68, 1.05] })),
    // The pretzel shop on the corner, below the terrace
    { from: [-34.2, -0.2], to: [-33.2, 0.3], posts: WHITE, sign: '#7fb6d8', shade: '#bcd3d6' },
    { from: [-33.2, 0.3], to: [-32.7, -0.65], posts: WHITE, sign: '#7fb6d8', shade: '#bcd3d6' },
    // The sweet shop between them and the hotel
    {
        ...{ from: [-33, 4], to: [-34.4, 2.8], posts: '#d95fa5', sign: '#f4f0ea' },
        ...{ shade: TIMBER, upper: [0.66, 0.98] },
    },
    // The curved front south of the ring
    ...(
        [
            [
                [-38.3, 0.8],
                [-38, 1.5],
            ],
            [
                [-38, 1.5],
                [-37.2, 2.2],
            ],
            [
                [-37.2, 2.2],
                [-36, 2.3],
            ],
        ] as const
    ).map(([to, from]): Front => ({ from, to, posts: BRONZE, shade: TIMBER, upper: [0.66, 1] })),
];

// Fluted towers with stepped corners and dark glass, like cinemas of the 1930s.
export const TOWERS = [
    { x: -37.6, z: -1.72, wide: 0.44, high: 2.05, turn: -0.3 },
    { x: -34.55, z: -0.28, wide: 0.42, high: 1.95, turn: 0.25 },
    { x: -38.58, z: 0.63, wide: 0.4, high: 1.75, turn: 0 },
] as const;

function addTower(pieces: Pieces, { x, z, wide, high, turn }: (typeof TOWERS)[number]): void {
    const put = pieces.group(x, z, 1, { turn });
    const half = wide / 2;
    addBox(put, STUCCO, [-half, half], [0, high], [-half, half]);
    for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
            const [cx, cz] = [side * half, end * half];
            const corner = [cx - 0.05, cx + 0.05] as const;
            addBox(put, FLUTE, corner, [0, high + 0.12], [cz - 0.05, cz + 0.05]);
        }
        for (const [low, top] of [
            [0.55, 0.95],
            [1.08, high - 0.12],
        ] as const) {
            const face = side * half;
            put(new BoxGeometry(wide * 0.55, top - low, 0.03), GLASS, [0, (low + top) / 2, face]);
            put(new BoxGeometry(0.03, top - low, wide * 0.55), GLASS, [face, (low + top) / 2, 0]);
        }
    }
    addBox(put, FLUTE, [-half * 0.6, half * 0.6], [high, high + 0.16], [-half * 0.6, half * 0.6]);
}

// The eight-sided lantern on the corner of the restaurant.
const LANTERN = { x: -35.03, z: 2.02, radius: 0.36 } as const;

function addLantern(pieces: Pieces): void {
    const put = pieces.group(LANTERN.x, LANTERN.z);
    const { radius } = LANTERN;
    const drum = (top: number, foot: number, tall: number) =>
        new CylinderGeometry(top, foot, tall, 8).rotateY(Math.PI / 8);
    put(drum(radius, radius, 1.4), STUCCO, [0, 0.7, 0]);
    put(drum(radius + 0.12, radius + 0.12, 0.07), BLACK, [0, 0.48, 0]);
    put(drum(radius + 0.05, radius + 0.02, 0.05), FLUTE, [0, 1.42, 0]);
    put(drum(radius * 0.72, radius * 0.72, 0.4), GLASS, [0, 1.62, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * radius * 0.8, 1.64, Math.cos(angle) * radius * 0.8] as const;
        put(new BoxGeometry(0.06, 0.46, 0.06), FLUTE, at, (post) => (post.rotation.y = angle));
    });
    put(drum(radius * 0.7, radius * 0.98, 0.09), STUCCO, [0, 1.88, 0]);
}

// The open bar in the middle of the square, under a ring of timber slats hung with vines.
export const RING_BAR = { x: -36.4, z: 0.4, radius: 1.06 } as const;

function addRingBar(pieces: Pieces): void {
    const put = pieces.group(RING_BAR.x, RING_BAR.z);
    const { radius } = RING_BAR;
    put(new CylinderGeometry(0.46, 0.46, 0.13, 16), '#5b4636', [0, 0.065, 0]);
    put(new CylinderGeometry(0.08, 0.08, 0.6, 8), TIMBER, [0, 0.44, 0]);
    const slab = (inner: number, outer: number, angle: number, spread: number, tilt = 0) => {
        const at = (r: number, turn: number, y: number) => [
            Math.sin(turn) * r,
            y,
            Math.cos(turn) * r,
        ];
        return band(
            [at(inner, angle - spread, 0.58 - tilt), at(inner, angle + spread, 0.58 - tilt)],
            [at(outer, angle - spread, 0.68 + tilt), at(outer, angle + spread, 0.68 + tilt)],
        );
    };
    around(20, (angle, i) => {
        put(slab(0.6, radius, angle, 0.115), '#b06a43', [0, 0, 0]);
        put(slab(0.62, radius + 0.03, angle + Math.PI / 20, 0.03, 0.012), '#4f7440', [0, 0, 0]);
        if (i % 2) return;
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        put(new BoxGeometry(0.035, 0.67, 0.035), TIMBER, [sin * 1, 0.335, cos * 1]);
        put(new BoxGeometry(0.035, 0.58, 0.035), TIMBER, [sin * 0.66, 0.29, cos * 0.66]);
        const lantern = new CylinderGeometry(0.035, 0.05, 0.11, 6);
        put(lantern, '#d9a050', [sin * 0.82, 0.58, cos * 0.82], undefined, WALL.neon);
    });
    const hoop = new CylinderGeometry(radius, radius, 0.03, 30, 1, true);
    put(hoop, TIMBER, [0, 0.67, 0]);
    put(new ConeGeometry(0.62, 0.12, 20), '#eae2cf', [0, 0.65, 0]);
}

// The sage-green restaurant whose long metal roof meets a barrel-topped porch.
const NAPLES = { x: -30.08, z: 1.28, turn: -0.34, long: 3.75, deep: 1.72 } as const;

function addNaples(pieces: Pieces): void {
    const { x, z, turn, long, deep } = NAPLES;
    const put = pieces.group(x, z, 1, { turn });
    const [SAGE, SLATE] = ['#a3ad95', '#70767a'];
    const [half, side] = [long / 2, deep / 2];
    addBox(put, SAGE, [-half, half], [0, 0.95], [-side, side], WALL.grid);
    put(wedge(deep + 0.24, 0.36, 2.7).rotateY(Math.PI / 2), SLATE, [0.5, 0.95, 0]);
    addBox(put, '#8b9a78', [-half - 0.04, -0.86], [0.95, 0.99], [-side - 0.05, side + 0.05]);
    for (let i = 0; i < 6; i++) {
        const at = -half + 0.05 + i * 0.18;
        addBox(put, '#b9bfa6', [at - 0.02, at + 0.02], [0.99, 1.03], [-side, side]);
    }
    addBox(put, '#8d9a80', [0.95, 1.87], [0, 1.02], [side - 0.1, side + 0.62], WALL.grid);
    put(barrel(0.5, 0.86), SLATE, [1.41, 1.02, side + 0.24]);
    addBox(put, GLASS, [1.12, 1.7], [0.03, 0.42], [side + 0.6, side + 0.64]);
    addBox(put, '#c98a45', [0.98, 1.84], [0.45, 0.5], [side + 0.55, side + 0.82]);
    addBox(put, BLACK, [1.1, 1.72], [0.56, 0.7], [side + 0.58, side + 0.66]);
    const words = { across: 1.41, out: side + 0.668 };
    const look = { gap: 0.09, base: 0.585, height: 0.075, colour: '#d8ccb0', glow: true } as const;
    addWords(pieces, { x, z, turn, ...words }, 'NAPLES', look);
    for (let i = 0; i < 5; i++) {
        const at = -1.55 + i * 0.5;
        addBox(put, GLASS, [at - 0.17, at + 0.17], [0.05, 0.4], [side - 0.02, side + 0.02]);
        addBox(
            put,
            i % 2 ? '#c94a3c' : '#4f8f5a',
            [at - 0.2, at + 0.2],
            [0.42, 0.46],
            [side - 0.02, side + 0.16],
        );
    }
}

// Half a barrel lying along z, closed at both ends.
function barrel(radius: number, long: number) {
    return new CylinderGeometry(radius, radius, long, 14, 1, false, -Math.PI / 2, Math.PI)
        .rotateX(-Math.PI / 2)
        .scale(1, 0.62, 1);
}

const JAZZ = { west: -44.6, east: -41, north: 0.9, south: 3 } as const;

// Creole galleries between two pavilions, under one dark roof round a courtyard.
function addJazzKitchen(pieces: Pieces): void {
    const put = pieces.group(-42.8, 1.95);
    const [CREAM, SLATE] = ['#ebe2cc', '#5f6a76'];
    const [x, z] = [(JAZZ.east - JAZZ.west) / 2, (JAZZ.south - JAZZ.north) / 2];
    addBox(put, CREAM, [-x, x], [0, 1.02], [-z, z], WALL.grid);
    const loop = (px: number, pz: number, y: number) =>
        [
            [-px, -pz],
            [px, -pz],
            [px, pz],
            [-px, pz],
            [-px, -pz],
        ].map(([ax = 0, az = 0]) => [ax, y, az]);
    put(band(loop(x + 0.1, z + 0.1, 1), loop(x + 0.1, z + 0.1, 1.06)), CREAM, [0, 0, 0]);
    put(band(loop(x + 0.1, z + 0.1, 1.06), loop(1.06, 0.62, 1.31)), SLATE, [0, 0, 0]);
    addCourtyard(put);
    // The gallery of two floors along the street
    const [near, far] = [-z - 0.38, -z + 0.02];
    addBox(put, CREAM, [-1, 1], [0.45, 0.5], [near, far]);
    addBox(put, CREAM, [-1.04, 1.04], [0.9, 0.95], [near - 0.02, far]);
    addBox(put, '#e0a14a', [-0.95, 0.95], [0.04, 0.4], [far - 0.05, far]);
    addBox(put, '#e8b765', [-0.95, 0.95], [0.54, 0.84], [far - 0.05, far]);
    for (let i = 0; i <= 6; i++) {
        const at = -0.96 + i * 0.32;
        addBox(put, CREAM, [at - 0.02, at + 0.02], [0, 0.92], [near, near + 0.04]);
    }
    for (const side of [-1, 1]) {
        const at = side * 1.42;
        addBox(put, '#e4d8c0', [at - 0.36, at + 0.36], [0, 1.08], [-z - 0.08, -z + 0.3], WALL.grid);
        put(slopes(0.86, 0.26, 0.62, 0), SLATE, [at, 1.2, -z + 0.1]);
        addBox(put, '#3f7fa8', [at - 0.26, at + 0.26], [0.4, 0.44], [-z - 0.24, -z - 0.06]);
    }
}

// The site where two restaurants are going up: new posts on a bare slab behind boards in many colours.
export const SITE: readonly Spot[] = [
    [-44.6, -6],
    [-41.6, -6],
    [-41.1, -4.4],
    [-42.6, -2.2],
    [-42.95, -1.35],
    [-44.6, -1.35],
];
const BOARDS = ['#d99a2b', '#6f9a45', '#5a3c2a', '#2f7fa3', '#b8392f', '#29292b'] as const;

function addSite(pieces: Pieces): void {
    SITE.forEach((from, side) => {
        const to = SITE[(side + 1) % SITE.length] ?? from;
        const { put, half } = alongWall(pieces, from, to);
        const boards = Math.round((half * 2) / 0.32);
        const wide = (half * 2) / boards;
        for (let i = 0; i < boards; i++) {
            const x = -half + (i + 0.5) * wide;
            const colour = BOARDS[(i + side * 2) % BOARDS.length] ?? BLACK;
            put(new BoxGeometry(wide * 0.92, 0.28, 0.02), colour, [x, 0.15, 0]);
        }
        addBox(put, WHITE, [-half, half], [0, 0.31], [-0.008, 0.008]);
    });
    const put = pieces.group(0, 0);
    addBox(put, '#b3aea3', [-44.35, -42.85], [0, 0.03], [-5.75, -1.55]);
    for (let z = -5.5; z < -1.7; z += 0.48) {
        addBox(put, '#d0b04a', [-44.2, -43], [0.03, 0.045], [z - 0.02, z + 0.02]);
    }
    for (const x of [-44.1, -43.5, -42.95]) {
        for (const z of [-5, -3.9, -2.8, -1.9]) {
            addBox(put, '#8c3b34', [x - 0.025, x + 0.025], [0, 0.62], [z - 0.025, z + 0.025]);
        }
    }
    // The old restaurant's stair tower still stands, before a dark screen along the back
    addBox(put, '#a39d90', [-44.05, -43.65], [0, 0.72], [-5.62, -5.2]);
    addBox(put, '#4f7ea6', [-44.07, -43.63], [0.72, 0.8], [-5.64, -5.18]);
    addBox(put, BLACK, [-44.52, -42.4], [0, 0.55], [-5.93, -5.88]);
}

// The bowling alley's street sides: a wall of glass between white slabs, over a dark red ground floor.
const ALLEY_SIDES: readonly (readonly [from: Spot, to: Spot, top: number])[] = [
    [[-40.3, -6.4], [-40.2, -5.6], 1.08],
    [[-40.2, -5.6], [-39.9, -4.2], 1.25],
    [[-39.9, -4.2], [-39.4, -2.8], 1.17],
    [[-39.4, -2.8], [-37.3, -3.39], 1.17],
];

const ALLEY_TOWER = { x: -39.62, z: -3.5, turn: 0.25 } as const;

function addBowlingFront(pieces: Pieces): void {
    ALLEY_SIDES.forEach(([from, to, top], side) => {
        const { put, half } = alongWall(pieces, from, to);
        addBox(put, '#7d2529', [-half, half], [0, 0.5], [-0.02, 0.03]);
        addBox(put, '#f3f1ec', [-half - 0.04, half + 0.04], [0.5, 0.56], [-0.03, 0.16]);
        addBox(
            put,
            '#f3f1ec',
            [-half - 0.04, half + 0.04],
            [top - 0.04, top + 0.045],
            [-0.03, 0.12],
        );
        const inner = [-half + 0.06, half - 0.06] as const;
        addBox(put, side ? GLASS : '#a4a6a6', inner, [0.58, top - 0.05], [-0.02, 0.03]);
        const bays = Math.round((half * 2) / 0.35);
        for (let i = 1; i < bays && side; i++) {
            const x = -half + (i * half * 2) / bays;
            addBox(put, '#e9e7e0', [x - 0.012, x + 0.012], [0.57, top - 0.05], [0, 0.045]);
        }
    });
    // The sandstone tower on the corner, with a tall plain sign on two sides
    const put = pieces.group(ALLEY_TOWER.x, ALLEY_TOWER.z, 1, { turn: ALLEY_TOWER.turn });
    addBox(put, '#c2a486', [-0.22, 0.22], [0, 1.52], [-0.2, 0.2]);
    for (const [low, high, colour] of [
        [0.7, 0.86, BLACK],
        [0.88, 1.04, WHITE],
        [1.06, 1.16, RUST],
        [1.18, 1.32, WHITE],
    ] as const) {
        addBox(put, colour, [-0.27, 0.13], [low, high], [0.1, 0.24]);
    }
    addBox(put, RUST, [-0.24, -0.18], [0.58, 1.38], [0.16, 0.22]);
}

export function addDowntownEast(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    BLOCKS.forEach((block) => addBlockHouse(put, block));
    for (const [x, z] of PATIO) {
        addBox(put, BLACK, [x - 0.02, x + 0.02], [0, 0.55], [z - 0.02, z + 0.02]);
    }
    FRONTS.forEach((front) => addFront(pieces, front));
    TOWERS.forEach((tower) => addTower(pieces, tower));
    addLantern(pieces);
    addRingBar(pieces);
    addNaples(pieces);
    addJazzKitchen(pieces);
    addSite(pieces);
    addBowlingFront(pieces);
}

export const downtownEastFootprints = (): readonly Flat[] => [
    flatOf(SITE),
    circle(LANTERN.x, LANTERN.z, LANTERN.radius + 0.02),
    circle(RING_BAR.x, RING_BAR.z, RING_BAR.radius),
    ...TOWERS.map(({ x, z, wide }) => circle(x, z, wide * 0.86)),
];

// The buildings, and the awnings and eaves that reach beyond their walls.
export const downtownEastCovers = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    ...FRONTS.flatMap(({ from, to }) => trellisCover({ line: [from, to], reach: 0.24 })),
    ...ALLEY_SIDES.flatMap(([from, to]) => trellisCover({ line: [from, to], reach: 0.17 })),
    placed({ x: ALLEY_TOWER.x, z: ALLEY_TOWER.z, turn: ALLEY_TOWER.turn }, square(0.28, 0.25)),
    placed(NAPLES, square(NAPLES.long / 2 + 0.05, NAPLES.deep / 2 + 0.2)),
    placed(NAPLES, [
        [0.9, 0],
        [1.95, 0],
        [1.95, NAPLES.deep / 2 + 0.85],
        [0.9, NAPLES.deep / 2 + 0.85],
    ]),
    boxFootprint([JAZZ.west - 0.12, JAZZ.east + 0.12], [JAZZ.north - 0.42, JAZZ.south + 0.12]),
    circle(RING_BAR.x, RING_BAR.z, RING_BAR.radius + 0.04),
    circle(LANTERN.x, LANTERN.z, LANTERN.radius + 0.13),
];

const square = (x: number, z: number): readonly Spot[] => [
    [-x, -z],
    [x, -z],
    [x, z],
    [-x, z],
];
