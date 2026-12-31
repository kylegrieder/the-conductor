import { CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import { CANNERY_AT, wallAt } from './fransokyo-walls';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addFence, addTimber, spaced, type Line } from './timber';
import { addShapedUmbrella, UMBRELLA_BROWN } from './umbrellas';

type Spot = readonly [x: number, z: number];

const [TIMBER, IRON] = ['#6a4630', '#26292a'];

// Everything here is set out along the beer hall's walls, from the survey and the aerial photograph.
const RAIL: Line = [
    [1.35, 0, -2.7],
    [-1.13, 0, -2.7],
    [-1.13, 0, -1.55],
];
const TABLES: readonly Spot[] = [
    ...[1.26, 0.92, 0.58, 0.24, -0.1, -0.44].map((x): Spot => [x, -2.49]),
    [-0.93, -2.5],
    [-0.95, -2.16],
    [-0.95, -1.82],
];
const SHADE = 0.16;
const worldSpot = (spot: Spot): Spot => {
    const [x = 0, z = 0] = placed(CANNERY_AT, [spot]);
    return [x, z];
};

// Where old boats lie upturned on a timber rack.
const RACK = { west: -0.75, east: 0.9, north: -2.3, south: -1.92, high: 0.42 } as const;
const RACK_POSTS = [-0.7, -0.18, 0.34, 0.85].flatMap((x) =>
    [RACK.north + 0.03, RACK.south - 0.03].map((z): Spot => [x, z]),
);
const BOATS = [
    [0.73, '#e8b45a'],
    [0.52, '#efe9dc'],
    [0, '#b86458'],
    [-0.21, '#efe9dc'],
    [-0.44, '#a9c0c4'],
    [-0.65, '#8fa67c'],
] as const;

function addRack(put: Put): void {
    const { west, east, north, south, high } = RACK;
    for (const [x, z] of RACK_POSTS) addTimber(put, TIMBER, [x, 0, z], [x, high, z], 0.045);
    for (const z of [north + 0.03, south - 0.03])
        addTimber(put, TIMBER, [west, high - 0.02, z], [east, high - 0.02, z], 0.04);
    for (let i = 0; i < 11; i++) {
        const x = west + 0.04 + (i * (east - west - 0.08)) / 10;
        const y = high + 0.012;
        addTimber(put, TIMBER, [x, y, north - 0.05], [x, y, south + 0.05], 0.026);
    }
    const middle = (north + south) / 2;
    for (const [x, hull] of BOATS) {
        const shell = new SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
        put(shell, hull, [x, high + 0.02, middle], (boat) => boat.scale.set(0.1, 0.085, 0.29));
    }
}

// Paper flags on a wire along the side of the rack towards the beer hall.
function addFlags(put: Put): void {
    const { west, east, south, high } = RACK;
    addTimber(put, IRON, [west, high + 0.13, south], [east, high + 0.13, south], 0.005);
    for (const x of [west, east])
        addTimber(put, TIMBER, [x, high - 0.03, south], [x, high + 0.14, south], 0.02);
    for (let i = 0; i < 11; i++) {
        const x = west + 0.1 + i * 0.145;
        addBox(
            put,
            i % 2 ? '#c8302a' : '#f4f0e6',
            [x - 0.03, x + 0.03],
            [high + 0.08, high + 0.13],
            [south - 0.002, south + 0.002],
        );
    }
}

function addTable(put: Put, [x, z]: Spot): void {
    addShapedUmbrella(put, [x, z], 'striped', UMBRELLA_BROWN, SHADE);
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + 0.4;
        const at = [x + Math.sin(angle) * 0.095, 0.024, z + Math.cos(angle) * 0.095] as const;
        put(new CylinderGeometry(0.02, 0.016, 0.048, 5), '#4a3a30', at);
    }
}

const terrace = (pieces: Pieces): Put =>
    pieces.group(CANNERY_AT.x, CANNERY_AT.z, 1, { turn: CANNERY_AT.turn });

// The rail along the water, without the name that it was given in 2023.
export function addTerraceRail(pieces: Pieces): void {
    const put = terrace(pieces);
    addFence(put, RAIL, { colour: IRON, height: 0.13, bars: 2, gap: 0.24, thick: 0.009 });
    for (const [x, , z] of spaced(RAIL, 0.42)) {
        put(new CylinderGeometry(0.026, 0.026, 0.16, 5, 1, true), '#4f3a2a', [x, 0.08, z]);
        put(new CylinderGeometry(0, 0.026, 0.018, 5, 1, true), '#d8d4c8', [x, 0.169, z]);
    }
}

// The name of the port, on the outer side of the rail.
function addPortName(pieces: Pieces, put: Put): void {
    for (const y of [0.066, 0.13])
        addTimber(put, IRON, [1.33, y, -2.728], [-1.1, y, -2.728], 0.014);
    const look = { gap: 0.105, base: 0.036, height: 0.13, colour: '#e8622c', glow: true } as const;
    addWords(
        pieces,
        { ...wallAt(CANNERY_AT, [0.12, -2.735], 'north'), out: 0 },
        'PORT OF SAN FRANSOKYO',
        look,
    );
}

export function addFransokyoTerrace(pieces: Pieces): void {
    const put = terrace(pieces);
    addRack(put);
    addFlags(put);
    const upright = pieces.group(0, 0);
    for (const table of TABLES) addTable(upright, worldSpot(table));
    addTerraceRail(pieces);
    addPortName(pieces, put);
}

const roundAt = (spot: Spot, radius: number): Flat => circle(...worldSpot(spot), radius);
const strip = (west: number, east: number, north: number, south: number): Flat =>
    placed(CANNERY_AT, [
        [west, north],
        [east, north],
        [east, south],
        [west, south],
    ]);

export const terraceFootprints = (): readonly Flat[] => [
    ...TABLES.map((table) => roundAt(table, 0.12)),
    ...RACK_POSTS.map((post) => roundAt(post, 0.035)),
    strip(-1.16, 1.38, -2.78, -2.67),
    strip(-1.16, -1.1, -2.7, -1.52),
];
// Umbrellas and boats cover the terrace from the rail to the way past the beer hall.
export const terraceRoofs = (): readonly Flat[] => [strip(-1.16, 1.45, -2.78, RACK.south + 0.05)];
