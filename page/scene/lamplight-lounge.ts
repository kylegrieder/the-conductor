import { ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addOnion, addPennant } from './bell-dome';
import { addBox } from './boxes';
import { addBulbRib, addBulbs, ringAt, squareAt } from './bulb-strings';
import { addHall, hallFootprints, METRE, type Hall } from './levels';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { DECK, surveyed } from './pier-level';
import { slopes, wedge } from './shapes';
import { addFence, addTimber, type Line, type Point } from './timber';
import { addUmbrella } from './umbrellas';

const [CREAM, TRIM, RED, FLOOR] = ['#e8dcc0', '#f4f1ea', '#c8303c', '#a8906c'];
const LAKE_GLASS = '#3e6e8a';

// The halls between the plaza and the bay, whose heights run from the foot of the pier.
const LOUNGE: Hall = {
    x: 0,
    z: 0,
    turn: 0,
    wall: CREAM,
    windows: WALL.victorian,
    levels: [
        ['red', -18.86, -18.32, 42.2, 43.1, 5, 8],
        ['grey', -18.32, -17.82, 42.1, 43.1, 7.6],
        ['berry', -17.82, -17.44, 42.1, 43.1, 7.6, 6.7],
    ],
};

// The upper deck over the bay, under a wide eight-sided roof with a lantern on top.
const PAVILION = { x: -18.12, z: 43.56, radius: 0.7 } as const;
const PAVILION_ROOF = { eaves: surveyed(7), top: surveyed(11), lantern: 0.17 } as const;
// The dining rooms at the level of the water: a pier with a round end, a veranda and a round bar.
const DOCK = { west: -20.75, east: -19.22, north: 41.08, south: 42.14 } as const;
const VERANDA = { west: -19.32, north: 42.22, south: 43.76 } as const;
const BAR = { x: -19.02, z: 44.55, radius: 0.54 } as const;
const TERRACE = { x: -17.95, z: 44.5, wide: 0.78, deep: 0.62 } as const;
const [LOW_FLOOR, LOW_EAVES] = [0.06, 0.235];
// The glass stair tower at the corner by the water, under a golden roof.
const GLASS = { x: -18.82, z: 41.78, radius: 0.34 } as const;
const GLASS_ROOF = { eaves: surveyed(11.6), top: surveyed(14) } as const;
const PARASOLS = [
    [-18.98, 42.3, LOW_FLOOR],
    [-19.02, 43.98, LOW_FLOOR],
    [-17.2, 43.55, DECK],
] as const;

// The corners of an eight-sided roof, with a flat side facing each point of the compass.
const corners = (x: number, y: number, z: number, radius: number): readonly Point[] =>
    Array.from({ length: 8 }, (_, i): Point => {
        const angle = ((i + 0.5) / 8) * Math.PI * 2;
        return [x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
    });
const TURN = Math.PI / 8;
const eightSided = (top: number, foot: number, high: number, open = false) =>
    new CylinderGeometry(top, foot, high, 8, 1, open).rotateY(TURN);

function addPavilion(put: Put): void {
    const { x, z, radius } = PAVILION;
    const { eaves, top, lantern } = PAVILION_ROOF;
    put(eightSided(radius - 0.04, radius - 0.04, 0.035), FLOOR, [x, DECK - 0.016, z]);
    put(eightSided(0.34, 0.34, eaves - DECK), CREAM, [x, (DECK + eaves) / 2, z], undefined, 1);
    put(eightSided(0.36, 0.36, DECK), CREAM, [x, DECK / 2, z], undefined, WALL.arcade);
    const [rim, crown] = [corners(x, eaves, z, radius), corners(x, top, z, lantern)];
    put(eightSided(lantern, radius, top - eaves, true), RED, [x, (eaves + top) / 2, z]);
    put(eightSided(radius, radius - 0.03, 0.03), TRIM, [x, eaves - 0.012, z]);
    rim.forEach((corner, i) => {
        const peak = crown[i];
        if (peak) addBulbRib(put, [corner, peak]);
    });
    for (const [px, , pz] of corners(x, 0, z, radius - 0.07)) {
        addTimber(put, TRIM, [px, 0, pz], [px, eaves, pz], 0.028);
    }
    const rail = corners(x, DECK, z, radius - 0.06);
    addFence(put, [...rail, ...rail.slice(0, 1)], {
        colour: TRIM,
        height: 0.12,
        bars: 2,
        gap: 0.14,
        thick: 0.009,
    });
    addLantern(put, [x, top, z]);
}

// The lattice dome over the middle of the pavilion, and the tall finial on it.
function addLantern(put: Put, [x, y, z]: Point): void {
    const { lantern } = PAVILION_ROOF;
    put(eightSided(lantern, lantern + 0.02, 0.07), TRIM, [x, y + 0.035, z], undefined, WALL.lace);
    put(eightSided(0.1, lantern + 0.03, 0.12, true), RED, [x, y + 0.13, z]);
    put(eightSided(0.05, 0.1, 0.07), RED, [x, y + 0.225, z]);
    const [foot, crown] = [corners(x, y + 0.075, z, 0.2), corners(x, y + 0.195, z, 0.105)];
    foot.forEach((from, i) => {
        const to = crown[(i + 1) % crown.length];
        const other = crown[i];
        if (to && other) {
            addTimber(put, TRIM, from, other, 0.01);
            addTimber(put, TRIM, from, to, 0.007);
        }
    });
    addOnion(put, [x, y + 0.27, z], 0.8);
    addPennant(put, [x, y + 0.46, z], RED);
}

function addVeranda(put: Put): void {
    const { west, north, south } = VERANDA;
    addBox(put, FLOOR, [west, west + 0.5], [LOW_FLOOR - 0.04, LOW_FLOOR], [north, south]);
    const rail: Line = [
        [west + 0.01, LOW_FLOOR, north],
        [west + 0.01, LOW_FLOOR, south],
    ];
    addFence(put, rail, { colour: TRIM, height: 0.08, gap: 0.2, thick: 0.009, braced: true });
    for (let i = 0; i < 6; i++) {
        const at = north + 0.03 + (i * (south - north - 0.06)) / 5;
        addTimber(put, TRIM, [west + 0.02, 0, at], [west + 0.02, LOW_EAVES + 0.03, at], 0.022);
    }
    const [low, high] = [LOW_EAVES + 0.02, LOW_EAVES + 0.12];
    addTimber(
        put,
        RED,
        [west + 0.21, (low + high) / 2, north - 0.02],
        [west + 0.21, (low + high) / 2, south + 0.02],
        0.5,
        0.025,
    );
}

// The open dining room on the dock, whose red roof ends in a round prow over the water.
function addDock(put: Put): void {
    const { west, east, north, south } = DOCK;
    const [middle, half] = [(north + south) / 2, (south - north) / 2];
    addBox(put, FLOOR, [west, east], [0.02, LOW_FLOOR], [north, south]);
    const deck = new CylinderGeometry(half, half, 0.04, 8, 1, false, Math.PI, Math.PI);
    put(deck, FLOOR, [west, 0.04, middle]);
    for (let i = 0; i < 5; i++) {
        const x = west + 0.04 + (i * (east - west - 0.08)) / 4;
        for (const z of [north + 0.04, south - 0.04])
            addTimber(put, TRIM, [x, 0, z], [x, LOW_EAVES, z], 0.022);
    }
    const rails: readonly Line[] = [north + 0.03, south - 0.03].map((z) => [
        [west, LOW_FLOOR, z],
        [east, LOW_FLOOR, z],
    ]);
    for (const rail of rails)
        addFence(put, rail, { colour: TRIM, height: 0.075, gap: 0.19, thick: 0.008, braced: true });
    const roof = wedge(half * 2 + 0.1, 0.11, east - west).rotateY(Math.PI / 2);
    put(roof, RED, [(west + east) / 2, LOW_EAVES, middle]);
    const prow = new ConeGeometry(half + 0.05, 0.11, 8, 1, false, Math.PI, Math.PI);
    put(prow, '#d9585c', [west, LOW_EAVES + 0.055, middle]);
}

function addLowRoofs(put: Put): void {
    const { x, z, radius } = BAR;
    put(eightSided(radius * 0.9, radius * 0.9, 0.05), FLOOR, [x, 0.035, z]);
    put(eightSided(0.02, radius, 0.13), RED, [x, LOW_EAVES + 0.065, z]);
    put(eightSided(0.2, 0.2, 0.09), '#6e4a34', [x, LOW_FLOOR + 0.045, z]);
    for (const [px, , pz] of corners(x, 0, z, radius * 0.86))
        addTimber(put, TRIM, [px, 0, pz], [px, LOW_EAVES, pz], 0.02);
    const { wide, deep } = TERRACE;
    const [halfWide, halfDeep] = [wide / 2, deep / 2];
    addBox(
        put,
        FLOOR,
        [TERRACE.x - halfWide, TERRACE.x + halfWide],
        [0.02, LOW_FLOOR],
        [TERRACE.z - halfDeep, TERRACE.z + halfDeep],
    );
    put(slopes(wide, 0.09, deep, 0.5), RED, [TERRACE.x, LOW_EAVES + 0.03, TERRACE.z]);
    for (const side of [-1, 1]) {
        const at = TERRACE.x + side * (halfWide - 0.05);
        const front = TERRACE.z + halfDeep - 0.05;
        addTimber(put, TRIM, [at, 0, front], [at, LOW_EAVES, front], 0.022);
    }
}

function addGlassTower(put: Put): void {
    const { x, z, radius } = GLASS;
    const { eaves, top } = GLASS_ROOF;
    put(eightSided(radius, radius, DECK + 0.04), CREAM, [x, (DECK + 0.04) / 2, z]);
    put(eightSided(radius * 0.95, radius * 0.95, eaves - DECK), LAKE_GLASS, [
        x,
        (eaves + DECK) / 2,
        z,
    ]);
    for (const [px, , pz] of corners(x, 0, z, radius * 0.97))
        addTimber(put, TRIM, [px, DECK, pz], [px, eaves, pz], 0.026);
    for (const y of [DECK + 0.05, (DECK + eaves) / 2 + 0.02, eaves - 0.02])
        put(eightSided(radius * 1.02, radius * 1.02, 0.03), TRIM, [x, y, z]);
    put(eightSided(0.085, radius * 1.22, top - eaves), '#d2ad68', [x, (eaves + top) / 2, z]);
    addOnion(put, [x, top, z], 0.9);
    addPennant(put, [x, top + 0.2, z], '#b5344f');
}

const HALL_EAVES: readonly Line[] = LOUNGE.levels.map(
    ([, west, east, north, south, high, highEast = high]): Line => {
        const [low, top] = [high * METRE + 0.012, highEast * METRE + 0.012];
        return [
            [east, top, south],
            [west, low, south],
            [west, low, north],
            [east, top, north],
        ];
    },
);
const EAVES: readonly Line[] = [
    ...HALL_EAVES,
    [
        [VERANDA.west - 0.04, LOW_EAVES + 0.045, VERANDA.south + 0.03],
        [VERANDA.west - 0.04, LOW_EAVES + 0.045, VERANDA.north - 0.03],
    ],
    squareAt(LOW_EAVES, [DOCK.west, DOCK.east], [DOCK.north - 0.05, DOCK.south + 0.05]),
    squareAt(
        LOW_EAVES,
        [TERRACE.x - TERRACE.wide / 2, TERRACE.x + TERRACE.wide / 2],
        [TERRACE.z - TERRACE.deep / 2, TERRACE.z + TERRACE.deep / 2],
    ),
    ringAt(BAR.x, LOW_EAVES, BAR.z, BAR.radius, TURN),
    ringAt(GLASS.x, GLASS_ROOF.eaves + 0.01, GLASS.z, GLASS.radius * 1.23, TURN),
    ringAt(PAVILION.x, PAVILION_ROOF.eaves, PAVILION.z, PAVILION.radius, TURN),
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
    // The two bell towers
    [-17.8, 41.05, 0.8],
    [-15.98, 41, 0.8],
];

export function addLamplightLounge(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addHall(pieces, LOUNGE);
    addPavilion(put);
    addVeranda(put);
    addDock(put);
    addLowRoofs(put);
    addGlassTower(put);
    EAVES.forEach((line) => addBulbs(put, line));
    for (const [x, z, base] of PARASOLS)
        addUmbrella(pieces.group(0, 0, 1, { base }), x, z, '#f0b72e', 0.12, 0.22);
}

export const loungeFootprints = (): readonly Flat[] => [
    ...hallFootprints(LOUNGE),
    circle(PAVILION.x, PAVILION.z, PAVILION.radius + 0.02),
    [-19.34, 42.2, -18.84, 42.2, -18.84, 43.78, -19.34, 43.78],
    [-20.77, 41.06, -19.2, 41.06, -19.2, 42.16, -20.77, 42.16],
    circle(DOCK.west, 41.61, 0.58),
    circle(GLASS.x, GLASS.z, GLASS.radius + 0.03),
    circle(BAR.x, BAR.z, BAR.radius),
    [-18.36, 44.17, -17.54, 44.17, -17.54, 44.83, -18.36, 44.83],
];
