import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox } from './boxes';
import type { Pieces, Put } from './pieces';
import { DECK, surveyed } from './pier-level';
import { band, prism } from './shapes';
import { addFence, addTimber, type Line, type Point } from './timber';
import { addUmbrella } from './umbrellas';

type Spot = readonly [x: number, z: number];

const [CREAM, TRIM, RED, FLOOR] = ['#e8dcc0', '#f4f1ea', '#c8303c', '#a8906c'];
const [SEAM, GILT, FLAT] = ['#a9242f', '#c9a24a', '#c4c8c2'];

const [EAVES, RIDGE, WELL] = [surveyed(8.5), surveyed(10.3), surveyed(9.2)];
// The roof's edge, down the west side, round the end over the bay and back up the east side.
const RIM: readonly Spot[] = [
    [-18.79, 42.2],
    [-18.79, 43.675],
    [-18.4, 44.065],
    [-17.85, 44.065],
    [-17.46, 43.675],
    [-17.46, 42.2],
];
// The top of the slopes, round the sunken roof where the kitchens' machines stand.
const CREST: readonly Spot[] = [
    [-18.31, 42.2],
    [-18.31, 43.5],
    [-18.22, 43.62],
    [-18.03, 43.62],
    [-17.83, 43.5],
    [-17.83, 42.2],
];
const LANTERN = { x: -18.13, z: 43.4, radius: 0.325 } as const;
const [LANTERN_EAVES, LANTERN_TOP] = [surveyed(11.6), surveyed(14.4)];
const BLOCK = { west: -18.46, east: -17.48, north: 41.48, south: 42.22 } as const;
const MACHINES = [
    [-18.1, 42.36, 0.2, 0.13, 10.3],
    [-18.13, 42.62, 0.12, 0.1, 9.9],
    [-17.98, 42.8, 0.14, 0.16, 9.8],
    [-18.15, 41.85, 0.16, 0.2, 9.9],
] as const;
const TURRETS: readonly Spot[] = [
    [-17.58, 41.58],
    [-17.58, 42.04],
];
const BALCONY: readonly Spot[] = [
    [-18.86, 42.24],
    [-18.86, 43.9],
    [-18.5, 44.36],
    [-17.72, 44.42],
    [-17.6, 44.26],
];

const lift = (spots: readonly Spot[], y: number): Line => spots.map(([x, z]): Point => [x, y, z]);
// The walls stand a little way in from the edge of the roof.
const WALLS: readonly Spot[] = RIM.map(([x, z]): Spot => [
    LANTERN.x + (x - LANTERN.x) * 0.93,
    z > LANTERN.z ? LANTERN.z + (z - LANTERN.z) * 0.93 : z,
]);

export const LOUNGE_EAVES: Line = lift(RIM, EAVES + 0.024);

function addSlopes(put: Put): void {
    const [rim, crest] = [lift(RIM, EAVES), lift(CREST, RIDGE)];
    put(band(rim, crest), RED, [0, 0, 0]);
    put(band(lift(CREST, WELL - 0.03), crest), CREAM, [0, 0, 0]);
    rim.slice(1).forEach((to, i) => {
        const from = rim[i];
        if (from) addTimber(put, TRIM, from, to, 0.026);
    });
    rim.forEach((low, i) => {
        const high = crest[i];
        if (high) addTimber(put, TRIM, low, high, 0.018);
    });
    for (let z = 42.45; z < 43.6; z += 0.25) {
        addTimber(put, SEAM, [-18.79, EAVES, z], [-18.31, RIDGE, z], 0.01);
        addTimber(put, SEAM, [-17.46, EAVES, z], [-17.83, RIDGE, z], 0.01);
    }
}

function addWell(put: Put): void {
    addBox(put, FLAT, [-18.32, -17.82], [WELL - 0.04, WELL], [42.2, 43.3]);
    for (const [x, z, wide, deep, top] of MACHINES)
        addBox(
            put,
            '#8d9694',
            [x - wide / 2, x + wide / 2],
            [surveyed(9), surveyed(top)],
            [z - deep / 2, z + deep / 2],
        );
}

// The flat-roofed block that joins the hall to the glass tower and the gateway.
function addBlock(put: Put): void {
    const { west, east, north, south } = BLOCK;
    const [high, wide, deep] = [surveyed(9.1), east - west, south - north];
    const middle: Spot = [(west + east) / 2, (north + south) / 2];
    const walls = new BoxGeometry(wide, high, deep);
    put(walls, CREAM, [middle[0], high / 2, middle[1]], undefined, WALL.victorian);
    addBox(put, FLAT, [west + 0.04, east - 0.04], [high, high + 0.006], [north + 0.04, south]);
    for (const [x, z] of TURRETS) {
        const foot = high - 0.02;
        put(new CylinderGeometry(0.07, 0.07, 0.2, 8), TRIM, [x, foot + 0.1, z]);
        put(new ConeGeometry(0.095, 0.11, 8), '#a5644e', [x, foot + 0.25, z]);
        put(new SphereGeometry(0.02, 6, 4), GILT, [x, foot + 0.31, z]);
    }
}

// The eight-sided lantern that stands up through the roof, over the middle of the rounded end.
function addLantern(put: Put): void {
    const { x, z, radius } = LANTERN;
    const ring = (top: number, foot: number, from: number, to: number) =>
        new CylinderGeometry(top, foot, to - from, 8)
            .rotateY(Math.PI / 8)
            .translate(0, (from + to) / 2, 0);
    const shoulder = surveyed(13.2);
    put(ring(radius, radius, WELL - 0.02, LANTERN_EAVES), TRIM, [x, 0, z], undefined, WALL.lace);
    put(ring(radius + 0.04, radius + 0.04, LANTERN_EAVES - 0.01, LANTERN_EAVES + 0.015), TRIM, [
        x,
        0,
        z,
    ]);
    put(ring(0.21, radius + 0.03, LANTERN_EAVES + 0.015, shoulder), RED, [x, 0, z]);
    put(ring(0.05, 0.21, shoulder, LANTERN_TOP), RED, [x, 0, z]);
    put(new SphereGeometry(0.04, 8, 6), GILT, [x, LANTERN_TOP + 0.02, z]);
    put(new ConeGeometry(0.022, 0.09, 6), GILT, [x, LANTERN_TOP + 0.085, z]);
}

export function addLoungeHall(put: Put): void {
    const loop = [...WALLS, ...WALLS.slice(0, 1)];
    const walls = band(lift(loop, DECK), lift(loop, EAVES + 0.02));
    put(band(lift(loop, 0), lift(loop, DECK)), CREAM, [0, 0, 0]);
    put(walls, CREAM, [0, 0, 0], undefined, WALL.victorian);
    addBlock(put);
    addWell(put);
    addSlopes(put);
    addLantern(put);
}

// The open deck round the end of the hall, with its rail, its piles and its umbrellas.
export function addUpperDeck(pieces: Pieces, put: Put): void {
    const floor: readonly Spot[] = [...BALCONY, [-17.6, 43.6], [-18.6, 42.24]];
    put(prism(floor, [DECK - 0.05, DECK - 0.012]), FLOOR, [0, 0, 0]);
    const rail = { colour: TRIM, height: 0.12, bars: 2, gap: 0.14, thick: 0.009 };
    addFence(put, lift(BALCONY, DECK - 0.012), rail);
    for (const [x, z] of BALCONY.slice(1))
        addTimber(put, TRIM, [x + 0.02, 0, z - 0.03], [x + 0.02, DECK - 0.04, z - 0.03], 0.032);
    const tables = pieces.group(0, 0, 1, { base: DECK - 0.012 });
    for (const [x, z] of [
        [-18.6, 44.06],
        [-18.34, 44.23],
        [-18.06, 44.25],
        [-17.79, 44.25],
    ] as const)
        addUmbrella(tables, x, z, RED, 0.12, 0.19);
}

const { west, east, north, south } = BLOCK;
export const loungeHallFootprints = (): readonly Flat[] => [
    RIM.flat(),
    [west, north, east, north, east, south, west, south],
    [...BALCONY.flat(), -17.6, 43.6, -18.6, 42.24],
];
