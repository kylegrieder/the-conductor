import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, type Span } from './boxes';
import { addHall, hallFootprints, METRE, type Hall } from './levels';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addSail, sailPosts, sailRoof, type Sail } from './sails';
import { band, slopes, wedge } from './shapes';
import { addFence, addPlanks, mitred, type Line } from './timber';
import { PIER_BRIDGE } from './waterfront-ways';

const [CREAM, TRIM, BLUE] = ['#ede6d6', '#f4f1ea', '#2c86b8'];
const [BERRY, GILT, RED] = ['#bd2c3c', '#c9a24a', '#c8303c'];
const LAKE_GLASS = '#3e6e8a';

const ARCH = { x: -16.87, z: 39.95, half: 0.51 } as const;
// The two towers with great onion domes, one on each side of the way in.
const TOWERS = [
    { x: -17.8, z: 41.05, pennant: '#2c6fb0' },
    { x: -15.98, z: 41, pennant: '#e8b830' },
] as const;
const TOWER_REACH = 0.36;

// An onion dome, wider than its neck and drawn up to a point.
function addOnion(put: Put, [x, y, z]: readonly [number, number, number], size: number): void {
    const dome = new SphereGeometry(size, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.72);
    put(dome, BERRY, [x, y, z]);
    put(new ConeGeometry(size * 0.62, size * 0.95, 10, 1, true), BERRY, [x, y + size * 1.24, z]);
    put(new CylinderGeometry(size * 1.005, size * 1.005, size * 0.08, 10, 1, true), GILT, [
        x,
        y + size * 0.05,
        z,
    ]);
}

function addTower(pieces: Pieces, { x, z, pennant }: (typeof TOWERS)[number]): void {
    const put = pieces.group(x, z);
    put(new CylinderGeometry(0.3, 0.32, 0.5, 8), CREAM, [0, 0.25, 0], undefined, WALL.grid);
    put(new CylinderGeometry(0.3, 0.42, 0.12, 8, 1, true), BLUE, [0, 0.52, 0]);
    put(new CylinderGeometry(0.3, 0.3, 0.08, 8), GILT, [0, 0.6, 0]);
    addOnion(put, [0, 0.9, 0], 0.36);
    put(new CylinderGeometry(0.11, 0.13, 0.2, 8), TRIM, [0, 1.52, 0]);
    addOnion(put, [0, 1.7, 0], 0.13);
    put(new CylinderGeometry(0.008, 0.008, 0.3, 4), GILT, [0, 2, 0]);
    put(new BoxGeometry(0.16, 0.07, 0.008), pennant, [0.08, 2.11, 0]);
}

// The arch over the end of the bridge, with blocks where its letters are.
function addArch(pieces: Pieces): void {
    const put = pieces.group(ARCH.x, ARCH.z);
    for (const side of [-1, 1]) {
        const x = side * ARCH.half;
        put(new BoxGeometry(0.13, 1.05, 0.13), CREAM, [x, 0.52, 0]);
        put(new BoxGeometry(0.15, 0.04, 0.15), '#2e5e8e', [x, 0.42, 0]);
        put(new BoxGeometry(0.16, 0.05, 0.16), '#2e5e8e', [x, 1.06, 0]);
        addOnion(put, [x, 1.16, 0], 0.07);
    }
    const bow = new CylinderGeometry(1, 1, 0.05, 16, 1, false, -Math.PI / 2, Math.PI);
    put(bow.rotateX(-Math.PI / 2).scale(0.5, 0.17, 1), '#2e5e8e', [0, 1.13, 0]);
    put(new BoxGeometry(1.02, 0.26, 0.05), '#2e5e8e', [0, 1.02, 0]);
    put(new BoxGeometry(0.94, 0.2, 0.07), '#efe3c4', [0, 1.02, 0]);
    for (let i = 0; i < 9; i++) {
        if (i === 5) continue;
        put(new BoxGeometry(0.055, 0.12, 0.09), '#8a2442', [-0.36 + i * 0.09, 1.02, 0]);
    }
    put(new SphereGeometry(0.06, 8, 6), '#e8b428', [0, 1.34, 0]);
}

// Lamplight Lounge, whose red roofs step down to the bay.
const LOUNGE: Hall = {
    x: 0,
    z: 0,
    turn: 0,
    wall: '#e8dcc0',
    windows: WALL.victorian,
    levels: [
        ['red', -18.86, -18.32, 42.2, 43.72, 7, 10],
        ['grey', -18.32, -17.82, 42.1, 43.12, 9.7],
        ['berry', -17.82, -17.44, 42.1, 43.7, 9.6, 8.7],
        ['red', -18.32, -17.82, 43.12, 43.75, 8.9],
        ['red', -18.5, -17.6, 43.72, 44.1, 6.2],
    ],
};
const DOCK = { west: -20.75, east: -19.22, north: 41.08, south: 42.14 } as const;
const VERANDA = { west: -19.32, north: 42.22, south: 43.76 } as const;
const GLASS = { x: -18.82, z: 41.78, radius: 0.36 } as const;
// The round bar over the water, and the low roof beside it.
const BAR = { x: -19.02, z: 44.55, radius: 0.54 } as const;
const TERRACE = { x: -17.95, z: 44.42, wide: 0.78, deep: 0.62 } as const;
// The hall that crosses above the bridge, and the great tent beside it.
const CROSSING = { west: -17.4, ridge: -16.85, east: -16.2, north: 41.52, south: 42.86 } as const;
const TENT: Sail = {
    colour: '#cf4f58',
    rim: [
        [-17.07, 0.95, 43.7],
        [-16.3, 0.92, 44.04],
        [-15.89, 0.8, 44.52],
        [-16.46, 0.8, 45.07],
        [-17.11, 0.88, 45.07],
        [-17.57, 0.88, 44.65],
        [-17.33, 0.92, 44.04],
    ],
    top: [-16.78, 1.16, 44.48],
    posts: [0, 2, 3, 4, 5],
};

function addVeranda(put: Put): void {
    const { west, north, south } = VERANDA;
    const floor: Line = [
        [west + 0.13, 0.07, north],
        [west + 0.13, 0.07, south],
    ];
    addPlanks(put, '#a8906c', floor, 0.26, 0.03);
    const rail: Line = [
        [west + 0.01, 0.07, north],
        [west + 0.01, 0.07, south],
    ];
    addFence(put, rail, { colour: TRIM, height: 0.12, gap: 0.2, thick: 0.01, braced: true });
    for (let i = 0; i < 6; i++) {
        const at = north + 0.03 + (i * (south - north - 0.06)) / 5;
        put(new BoxGeometry(0.03, 0.4, 0.03), TRIM, [west + 0.02, 0.2, at]);
    }
    const awning = new BoxGeometry(0.5, 0.03, south - north + 0.06);
    put(awning, RED, [west + 0.21, 0.44, (north + south) / 2], (roof) => {
        roof.rotation.z = 0.2;
    });
}

// The open pavilion on the dock, whose red roof ends in a round prow over the water.
function addDock(put: Put): void {
    const { west, east, north, south } = DOCK;
    const [middle, half] = [(north + south) / 2, (south - north) / 2];
    addBox(put, '#a8906c', [west, east], [0.02, 0.07], [north, south]);
    for (const x of [west + 0.05, -19.98, east - 0.05]) {
        for (const z of [north + 0.05, south - 0.05]) {
            addBox(put, TRIM, [x - 0.013, x + 0.013], [0.06, 0.36], [z - 0.013, z + 0.013]);
        }
    }
    const roof = wedge(half * 2 + 0.1, 0.11, east - west).rotateY(Math.PI / 2);
    put(roof, RED, [(west + east) / 2, 0.35, middle]);
    const prow = new ConeGeometry(half + 0.05, 0.11, 8, 1, false, Math.PI, Math.PI);
    put(prow, '#dc6a6c', [west, 0.405, middle]);
}

// The glass tower at the corner by the water, under a golden roof.
function addGlassTower(put: Put): void {
    const { x, z, radius } = GLASS;
    put(new CylinderGeometry(radius, radius, 0.5, 8), '#e8dcc0', [x, 0.25, z]);
    put(new CylinderGeometry(radius * 0.96, radius * 0.96, 0.78, 8), LAKE_GLASS, [x, 0.88, z]);
    for (const y of [0.5, 0.88, 1.26]) {
        put(new CylinderGeometry(radius * 1.03, radius * 1.03, 0.035, 8), TRIM, [x, y, z]);
    }
    put(new CylinderGeometry(0.08, radius * 1.2, 0.36, 8), '#d2ad68', [x, 1.45, z]);
    addOnion(put, [x, 1.7, z], 0.08);
}

function addRedRoofs(put: Put): void {
    const { x, z, radius } = BAR;
    put(new CylinderGeometry(radius * 0.9, radius * 0.9, 0.06, 8), '#a8906c', [x, 0.05, z]);
    put(new ConeGeometry(radius, 0.13, 8), RED, [x, 0.33, z]);
    put(new CylinderGeometry(0.02, 0.02, 0.28, 5), TRIM, [x, 0.18, z]);
    const { wide, deep } = TERRACE;
    put(slopes(wide, 0.1, deep, 0.5), RED, [TERRACE.x, 0.35, TERRACE.z]);
    for (const side of [-1, 1]) {
        const at = TERRACE.x + side * (wide / 2 - 0.05);
        put(new BoxGeometry(0.025, 0.3, 0.025), TRIM, [at, 0.15, TERRACE.z + deep / 2 - 0.05]);
    }
    // The spire where the roofs meet
    put(new CylinderGeometry(0.2, 0.24, 0.3, 8), TRIM, [-18.12, 1.17, 43.44]);
    put(new ConeGeometry(0.3, 0.42, 8), RED, [-18.12, 1.52, 43.44]);
    addOnion(put, [-18.12, 1.76, 43.44], 0.07);
}

function addCrossing(put: Put): void {
    const { west, ridge, east, north, south } = CROSSING;
    const [floor, eaves, top] = [0.74, 1.06, 1.24];
    addBox(put, '#cfd6d6', [west, east], [floor, eaves], [north, south], WALL.victorian);
    for (const [x, colour] of [
        [west, '#c3cccd'],
        [east, '#93a4a9'],
    ] as const) {
        const slope = [
            [
                [x, eaves, north],
                [x, eaves, south],
            ],
            [
                [ridge, top, north],
                [ridge, top, south],
            ],
        ] as const;
        put(x < ridge ? band(slope[0], slope[1]) : band(slope[1], slope[0]), colour, [0, 0, 0]);
    }
    for (const z of [north, south]) {
        const gable = [
            [west, eaves, z],
            [ridge, eaves, z],
            [east, eaves, z],
        ] as const;
        const peak = [
            [west, eaves, z],
            [ridge, top, z],
            [east, eaves, z],
        ] as const;
        put(z === south ? band(gable, peak) : band(peak, gable), '#cfd6d6', [0, 0, 0]);
        for (const x of [west + 0.03, east - 0.03]) {
            addBox(put, CREAM, [x - 0.03, x + 0.03], [0, floor], [z - 0.03, z + 0.03]);
        }
    }
}

const BULB = '#ffe0a8';
const ringAt = (x: number, y: number, z: number, radius: number): Line =>
    Array.from({ length: 9 }, (_, i): Line[number] => {
        const angle = (i / 8) * Math.PI * 2;
        return [x - Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
    });
const squareAt = (y: number, [w, e]: Span, [n, s]: Span): Line => [
    [w, y, n],
    [e, y, n],
    [e, y, s],
    [w, y, s],
    [w, y, n],
];

// The strings of bulbs along the eaves run clockwise, so that each ribbon leans outwards.
const EAVES: readonly Line[] = [
    ...LOUNGE.levels.map(([, west, east, north, south, high, highEast = high]): Line => {
        const [low, top] = [high * METRE + 0.012, highEast * METRE + 0.012];
        return [
            [east, top, south],
            [west, low, south],
            [west, low, north],
            [east, top, north],
        ];
    }),
    [
        [VERANDA.west - 0.04, 0.395, VERANDA.south + 0.03],
        [VERANDA.west - 0.04, 0.395, VERANDA.north - 0.03],
    ],
    squareAt(0.35, [DOCK.west, DOCK.east], [DOCK.north - 0.05, DOCK.south + 0.05]),
    squareAt(
        0.35,
        [TERRACE.x - TERRACE.wide / 2, TERRACE.x + TERRACE.wide / 2],
        [TERRACE.z - TERRACE.deep / 2, TERRACE.z + TERRACE.deep / 2],
    ),
    ringAt(BAR.x, 0.265, BAR.z, BAR.radius),
    ringAt(GLASS.x, 1.27, GLASS.z, GLASS.radius * 1.2),
    ringAt(-18.12, 1.31, 43.44, 0.3),
    [
        [CROSSING.west, 1.07, CROSSING.north],
        [CROSSING.ridge, 1.25, CROSSING.north],
        [CROSSING.east, 1.07, CROSSING.north],
    ],
    [
        [CROSSING.east, 1.07, CROSSING.south],
        [CROSSING.ridge, 1.25, CROSSING.south],
        [CROSSING.west, 1.07, CROSSING.south],
    ],
    [...TENT.rim, ...TENT.rim.slice(0, 1)],
    ...TOWERS.map(({ x, z }) => ringAt(x, 0.93, z, 0.37)),
];

// Where the roofs, the tent and the towers are lit from below, and how far each light reaches.
export const LOUNGE_LIGHTS: readonly (readonly [x: number, z: number, reach: number])[] = [
    [-18.3, 42.95, 1.5],
    [DOCK.west + 0.75, 41.61, 1.2],
    [GLASS.x, GLASS.z, 0.8],
    [BAR.x, BAR.z, 1],
    [TERRACE.x, TERRACE.z, 0.9],
    [-16.8, 42.2, 1.1],
    [-16.75, 44.45, 1.3],
    // Knick's Knacks and the ice cream stand
    [-15.1, 43.5, 1],
    [-13.8, 43.7, 0.7],
    ...TOWERS.map(({ x, z }) => [x, z, 0.8] as const),
];

function addBulbs(put: Put, line: Line): void {
    const outer = mitred(line, 0.024).map(([x, y, z]) => [x, y - 0.014, z] as const);
    const inner = line.map(([x, y, z]) => [x, y + 0.014, z] as const);
    put(band(outer, inner), BULB, [0, 0, 0], undefined, WALL.neon);
}

function addLamplight(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addHall(pieces, LOUNGE);
    addVeranda(put);
    addDock(put);
    addGlassTower(put);
    addRedRoofs(put);
    addCrossing(put);
    addSail(put, TENT);
    EAVES.forEach((line) => addBulbs(put, line));
}

export function addPierGateway(pieces: Pieces): void {
    addArch(pieces);
    TOWERS.forEach((tower) => addTower(pieces, tower));
    addLamplight(pieces);
}

const box = (x: number, z: number, w: number, d: number): Flat =>
    placed({ x, z, turn: 0 }, [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
    ]);

export const gatewayFootprints = (): readonly Flat[] => [
    ...TOWERS.map(({ x, z }) => circle(x, z, TOWER_REACH)),
    ...[-1, 1].map((side) => box(ARCH.x + side * ARCH.half, ARCH.z, 0.17, 0.17)),
    ...hallFootprints(LOUNGE),
    box((VERANDA.west - 18.86) / 2, 42.99, 0.5, 1.56),
    box((DOCK.west + DOCK.east) / 2, 41.61, 1.56, 1.1),
    circle(DOCK.west, 41.61, 0.55),
    circle(GLASS.x, GLASS.z, GLASS.radius + 0.03),
    circle(BAR.x, BAR.z, BAR.radius),
    box(TERRACE.x, TERRACE.z, TERRACE.wide, TERRACE.deep),
    ...[CROSSING.north, CROSSING.south].flatMap((z) =>
        [CROSSING.west + 0.03, CROSSING.east - 0.03].map((x) => box(x, z, 0.08, 0.08)),
    ),
    ...sailPosts(TENT),
];
export const gatewayRoofs = (): readonly Flat[] => [
    sailRoof(TENT),
    box((CROSSING.west + CROSSING.east) / 2, 42.19, 1.2, 1.34),
    box(ARCH.x, ARCH.z, PIER_BRIDGE.width + 0.3, 0.3),
];
