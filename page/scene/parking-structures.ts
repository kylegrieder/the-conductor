import { CylinderGeometry, type BufferGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle, type Span } from './boxes';
import { carBody } from './cars';
import { standingOn } from './cleared';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band } from './shapes';
import { addTimber, type Point } from './timber';

const CONCRETE = '#d9d5cb';
const SHADE = '#3c3e42';
const RAMP = '#b7b4a8';
const WHITE = '#f1f0ea';
const TILE = '#e4e2da';
// The trams pass below the first floor, so it stands higher than the rest are apart.
const [GROUND_FLOOR, STOREY] = [0.45, 0.38];

type Plan = readonly [x: Span, z: Span];

interface Deck {
    readonly name: string;
    readonly x: Span;
    readonly z: Span;
    readonly floors: number;
    readonly roof: string;
    // Rows of cars on the open roof.
    readonly rows: readonly number[];
    // The solid ground floor, short of a walk or road below the floors above.
    readonly solid: readonly Plan[];
    // An opening through every floor.
    readonly well?: Plan;
}

export const DECKS: readonly Deck[] = [
    {
        name: 'north',
        ...{ x: [-83.5, -49.25], z: [-77.2, -59.9] },
        floors: 6,
        roof: '#b3ae9f',
        solid: [
            [
                [-83, -50.15],
                [-76.7, -68.3],
            ],
            [
                [-83, -50.15],
                [-65.7, -61.4],
            ],
        ],
        well: [
            [-81.2, -51.6],
            [-67.85, -66.15],
        ],
        rows: [
            -76.85, -75.95, -75.5, -74.4, -73.95, -72.85, -72.4, -71.35, -70.9, -69.8, -69.35,
            -68.25, -65.75, -64.75, -64.3, -63.25, -62.8, -61.75, -61.3, -60.3,
        ],
    },
    {
        name: 'south',
        ...{ x: [-83.1, -58.1], z: [-56.6, -42.4] },
        floors: 6,
        roof: '#b4b8b0',
        solid: [
            [
                [-82.6, -63.4],
                [-56.1, -42.9],
            ],
        ],
        rows: [
            -55.05, -54.6, -53.45, -53, -51.95, -51.5, -50.4, -49.95, -48.95, -48.5, -47.45, -47,
            -45.95, -45.5, -44.45, -44, -42.85,
        ],
    },
];
const levelOf = (floor: number): number => GROUND_FLOOR + (floor - 1) * STOREY;
export const roofOf = ({ floors }: Pick<Deck, 'floors'>): number => levelOf(floors);
const TOP = roofOf({ floors: 6 });

// Where the trams' road passes under an edge, which its columns stand clear of.
const GATES = [
    [-61.2, -56.5],
    [-58.4, -43.9],
    [-58.8, -60],
    [-49.4, -60.5],
] as const;

// A deck's floor in up to four parts, round its well.
function partsOf({ x, z, well }: Deck): readonly Plan[] {
    if (!well) return [[x, z]];
    const [[west, east], [north, south]] = well;
    return [
        [x, [z[0], north]],
        [x, [south, z[1]]],
        [
            [x[0], west],
            [north, south],
        ],
        [
            [east, x[1]],
            [north, south],
        ],
    ];
}

function addRail(put: Put, [[west, east], [north, south]]: Plan, out: number): void {
    const up: Span = [TOP - 0.03, TOP + 0.13];
    const [thin, far] = [0.07, 0.01];
    // Its outer face stands clear of the floors' edge, on whichever side of the rail that is
    const beside = (edge: number, way: number): Span => {
        const ends = [edge + way * far, edge - way * thin];
        return [Math.min(...ends), Math.max(...ends)];
    };
    addBox(put, CONCRETE, [west, east], up, beside(north, -out));
    addBox(put, CONCRETE, [west, east], up, beside(south, out));
    addBox(put, CONCRETE, beside(west, -out), up, [north + thin, south - thin]);
    addBox(put, CONCRETE, beside(east, out), up, [north + thin, south - thin]);
}

// Open floors, each with a solid rail round it, over a dark inside that is set well back.
function addDeck(put: Put, deck: Deck): void {
    const [[west, east], [north, south]] = [deck.x, deck.z];
    deck.solid.forEach(([x, [back, front]]) => {
        addBox(put, SHADE, x, [0, GROUND_FLOOR], [back, front]);
        const inner: Span = [back, front === -61.4 ? south - 0.5 : front];
        addBox(
            put,
            SHADE,
            [west + 0.5, east - 0.5],
            [GROUND_FLOOR + 0.02, TOP - 0.04],
            inner,
            WALL.neon,
        );
    });
    for (const [x, z] of partsOf(deck)) {
        for (let floor = 1; floor <= deck.floors; floor++) {
            const [up, last] = [levelOf(floor), floor === deck.floors];
            addBox(put, last ? deck.roof : CONCRETE, x, [up - 0.06, last ? up : up + 0.12], z);
        }
    }
    addRail(
        put,
        [
            [west, east],
            [north, south],
        ],
        1,
    );
    if (deck.well) addRail(put, deck.well, -1);
    for (const [x, z] of columnsOf(deck)) {
        addBox(put, CONCRETE, [x - 0.05, x + 0.05], [0, TOP - 0.05], [z - 0.05, z + 0.05]);
    }
}

type Spot = readonly [x: number, z: number];

// The columns round the open edge, but not where guests walk in.
function columnsOf({ x: [west, east], z: [north, south] }: Deck): readonly Spot[] {
    const across = Math.round((east - west) / 1.8);
    const along = Math.round((south - north) / 1.8);
    const rows = Array.from({ length: across + 1 }, (_, i): readonly Spot[] => {
        const x = west + 0.12 + (i / across) * (east - west - 0.24);
        return [
            [x, north + 0.12],
            [x, south - 0.12],
        ];
    });
    const sides = Array.from({ length: along - 1 }, (_, i): readonly Spot[] => {
        const z = north + 0.12 + ((i + 1) / along) * (south - north - 0.24);
        return [
            [west + 0.12, z],
            [east - 0.12, z],
        ];
    });
    return [...rows, ...sides]
        .flat()
        .filter(([x, z]) => !GATES.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 0.75));
}

interface Ramp {
    // Where it leaves the ground and where it meets the roof, along a line of latitude.
    readonly x: Span;
    readonly z: number;
    readonly wide: number;
}
// Beside the northern structure, in its well, and between the two of them.
const RAMPS: readonly Ramp[] = [
    { x: [-78.4, -53], z: -77.68, wide: 0.86 },
    { x: [-57.6, -81.1], z: -66.55, wide: 0.72 },
    { x: [-77.9, -59.75], z: -57.6, wide: 1.1 },
];

// A long straight ramp from the ground to the roof, on walls that stand across it.
function addRamp(put: Put, { x: [foot, head], z, wide }: Ramp): void {
    const rise = (x: number) => ((x - foot) / (head - foot)) * (TOP - 0.06);
    addTimber(put, RAMP, [foot, 0, z], [head, TOP - 0.06, z], wide, 0.08);
    for (const side of [-1, 1]) {
        const edge = z + side * (wide / 2 - 0.03);
        addTimber(put, CONCRETE, [foot, 0.1, edge], [head, TOP + 0.04, edge], 0.05, 0.16);
    }
    const way = Math.sign(head - foot);
    for (let x = foot + way * 5; (head - x) * way > 1; x += way * 2.9) {
        if (GATES.some(([gx, gz]) => Math.abs(gx - x) < 0.9 && Math.abs(gz - z) < 1.6)) continue;
        const half = wide / 2 - 0.08;
        addBox(put, CONCRETE, [x - 0.07, x + 0.07], [0, rise(x) - 0.02], [z - half, z + half]);
    }
}

// The bridges between the two roofs, and the flat end of the northern ramp.
function addLinks(put: Put): void {
    for (const [x, z] of [
        [
            [-82.7, -81.55],
            [-59.9, -56.6],
        ],
        [
            [-59.75, -58.1],
            [-59.9, -56.6],
        ],
        [
            [-53, -49.9],
            [-78.11, -77.2],
        ],
    ] satisfies readonly Plan[]) {
        addBox(put, RAMP, x, [TOP - 0.1, TOP - 0.01], z);
        const along = x[1] - x[0] > z[1] - z[0];
        const edges = along ? [z[0]] : x;
        for (const edge of edges) {
            const rail: Span = [edge - 0.03, edge + 0.03];
            addBox(put, CONCRETE, along ? x : rail, [TOP - 0.12, TOP + 0.13], along ? rail : z);
        }
    }
    // The narrow lower floors along the western side
    addBox(put, SHADE, [-84.05, -83.5], [0, 1.06], [-76.9, -60.1]);
    for (const up of [0.45, 0.83, 1.1]) {
        addBox(put, CONCRETE, [-84.15, -83.52], [up - 0.06, up + 0.06], [-77, -60]);
    }
}

// A stair and lift tower against the outside of a structure.
function addStairs(put: Put, x: number, z: number, height: number): void {
    addBox(put, TILE, [x - 0.36, x + 0.36], [0, height + 0.5], [z - 0.3, z + 0.3]);
    addBox(put, '#8fa3ad', [x - 0.1, x + 0.1], [0.3, height + 0.2], [z - 0.32, z + 0.32]);
    addBox(put, CONCRETE, [x - 0.4, x + 0.4], [height + 0.5, height + 0.56], [z - 0.34, z + 0.34]);
}

interface Escalator {
    readonly from: readonly [x: number, z: number];
    readonly to: readonly [x: number, z: number];
    readonly top: number;
    readonly width: number;
}

// The flights that fan down to the plaza from each structure.
export const ESCALATORS: readonly Escalator[] = [
    { from: [-51.95, -59.8], to: [-53.9, -57.1], top: 1.97, width: 0.62 },
    { from: [-51.7, -59.8], to: [-52.45, -57.65], top: 1.21, width: 0.5 },
    { from: [-51.3, -59.8], to: [-51.5, -58.3], top: 0.83, width: 0.45 },
    { from: [-55.95, -44.6], to: [-55.95, -47.9], top: 1.9, width: 0.5 },
    { from: [-55.3, -44.6], to: [-55.1, -46.85], top: 1.35, width: 0.5 },
    { from: [-54.7, -44.5], to: [-54.4, -46], top: 0.75, width: 0.42 },
];

// A moving stair in a solid trough, under a white cloth roof on slanting struts.
function addEscalator(put: Put, { from, to, top, width }: Escalator): void {
    const [[fx, fz], [tx, tz]] = [from, to];
    const long = Math.hypot(tx - fx, tz - fz);
    const [ax, az] = [(tx - fx) / long, (tz - fz) / long];
    const at = (share: number, up: number, side = 0): Point => [
        fx + (tx - fx) * share - az * side,
        top * (1 - share) + up,
        fz + (tz - fz) * share + ax * side,
    ];
    addTimber(put, '#5b5e63', at(0, 0.02), at(1, 0.03), width * 0.8, 0.06);
    for (const side of [-1, 0, 1]) {
        addTimber(
            put,
            TILE,
            at(0, 0.1, side * width * 0.42),
            at(1, 0.1, side * width * 0.42),
            0.04,
            0.2,
        );
    }
    const ribs = Math.max(4, Math.round(long / 0.4));
    const arch = (share: number) =>
        [-0.62, -0.36, 0, 0.36, 0.62].map((side, i) =>
            at(share, 0.42 + ([0, 0.1, 0.14, 0.1, 0][i] ?? 0), side * width),
        );
    const arches = Array.from({ length: ribs + 1 }, (_, i) => arch(-0.06 + (i / ribs) * 1.12));
    arches.slice(1).forEach((near, i) => put(band(near, arches[i] ?? near), WHITE, [0, 0, 0]));
    for (let i = 0; i <= ribs; i += 2) {
        const share = Math.min(i / ribs, 1);
        for (const side of [-1, 1]) {
            addTimber(
                put,
                '#c9cccd',
                at(share, 0, side * width * 0.46),
                at(share, 0.44, side * width * 0.6),
                0.025,
            );
        }
    }
    for (const share of [0.12, 0.45]) {
        const [x, y, z] = at(share, 0);
        if (y > 0.35) addBox(put, TILE, [x - 0.07, x + 0.07], [0, y], [z - 0.07, z + 0.07]);
    }
}

// The round hall at the southern corner, raised on columns so that the trams pass beneath it.
function addRotunda(pieces: Pieces): void {
    const put = pieces.group(-55.2, -43.6);
    put(new CylinderGeometry(1.7, 1.7, 0.12, 24), CONCRETE, [0, 0.72, 0]);
    put(new CylinderGeometry(1.5, 1.5, 1.7, 24, 1, true), '#8fb4c2', [0, 1.6, 0]);
    for (const up of [1.2, 1.75]) put(new CylinderGeometry(1.62, 1.62, 0.1, 24), WHITE, [0, up, 0]);
    put(new CylinderGeometry(1.75, 1.68, 0.12, 24), WHITE, [0, 2.48, 0]);
    put(new CylinderGeometry(0.4, 1.7, 0.1, 24, 1, true), WHITE, [0, 2.59, 0]);
    put(new CylinderGeometry(0.4, 0.4, 0.02, 16), WHITE, [0, 2.63, 0]);
    around(16, (angle) => {
        const [x, z] = [Math.sin(angle) * 1.56, Math.cos(angle) * 1.56];
        put(new CylinderGeometry(0.035, 0.035, 1.74, 5, 1, true), WHITE, [x, 1.6, z]);
    });
    // Clear of the trams' road, which runs east and west below the middle
    for (const [x, z] of [
        [-1.05, 1.15],
        [0, 1.5],
        [1.05, 1.15],
        [-1.05, -1.15],
        [0, -1.5],
        [1.05, -1.15],
    ] as const) {
        put(new CylinderGeometry(0.08, 0.08, 0.68, 8, 1, true), CONCRETE, [x, 0.34, z]);
    }
}

// The footbridge over the road, from the round hall to the walk to the shops.
function addFootbridge(put: Put): void {
    const [level, line] = [0.78, -55.87] as const;
    addBox(put, CONCRETE, [line - 0.36, line + 0.36], [level - 0.08, level], [-42.1, -37.4]);
    for (const side of [-1, 1]) {
        const x = line + side * 0.34;
        addBox(put, '#5d8a86', [x - 0.015, x + 0.015], [level, level + 0.17], [-41.9, -37.4]);
        for (const z of [-41.8, -40.3, -38.9, -37.5]) {
            addBox(
                put,
                WHITE,
                [x - 0.025, x + 0.025],
                [level, level + 0.5],
                [z - 0.025, z + 0.025],
            );
        }
    }
    addBox(put, WHITE, [line - 0.46, line + 0.46], [level + 0.5, level + 0.55], [-41.9, -37.35]);
    for (const z of [-41.2, -37.6]) {
        addBox(put, CONCRETE, [line - 0.12, line + 0.12], [0, level - 0.06], [z - 0.12, z + 0.12]);
    }
}

// The long bend that brings guests from the bridge down to the walk to the shops.
const WALK_DOWN: readonly Point[] = [
    [-55.87, 0.74, -37.42],
    [-55.5, 0.7, -36.8],
    [-54.9, 0.64, -36.3],
    [-54.1, 0.57, -35.98],
    [-53.2, 0.49, -35.8],
    [-52.4, 0.42, -35.3],
    [-51.85, 0.34, -34.5],
    [-51.62, 0.27, -33.5],
    [-51.57, 0.12, -31],
    [-51.57, 0.02, -28.9],
];

function addWalkDown(put: Put): void {
    const beside = (side: number, up: number) =>
        WALK_DOWN.map(([x, y, z], i): Point => {
            const [from, to] = [WALK_DOWN[i - 1] ?? [x, y, z], WALK_DOWN[i + 1] ?? [x, y, z]];
            const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
            const long = Math.hypot(dx, dz) / side;
            return [x - dz / long, y + up, z + dx / long];
        });
    const [left, right] = [beside(-0.24, 0), beside(0.24, 0)];
    put(band(left, right), '#c9c5ba', [0, 0, 0]);
    // Its solid sides reach the ground, as the bank below them does
    for (const [edge, side] of [
        [left, -0.24],
        [right, 0.24],
    ] as const) {
        const [top, foot] = [beside(side, 0.13), edge.map(([x, , z]): Point => [x, 0, z])];
        put(band(top, foot), CONCRETE, [0, 0, 0]);
        put(band(foot, top), CONCRETE, [0, 0, 0]);
    }
}

const SHADE_POSTS = Array.from({ length: 7 }, (_, i) => -56 + i * 1.15).flatMap((z) =>
    [-57.11, -57.99].map((x): Spot => [x, z]),
);

// The long shade over the security gates between the two structures.
function addGateShade(put: Put): void {
    addBox(put, '#5f7f97', [-58.08, -57.02], [0.7, 0.76], [-56.35, -48.85]);
    for (const [x, z] of SHADE_POSTS) {
        addBox(put, '#c9cccd', [x - 0.03, x + 0.03], [0, 0.7], [z - 0.03, z + 0.03]);
    }
}

const STAIRS = [
    [-83.1, -77.5],
    [-75.3, -59.62],
    [-66.6, -59.62],
    [-57.75, -59.35],
    [-57.75, -56.98],
    [-57.75, -48.4],
    [-57.7, -44.75],
    [-57.7, -42.4],
] as const;

const LIFTS = [-55.3, -54.22] as const;

// The lift hall over the escalators, the lift towers beside it, and the open frame round the corner.
function addCorner(put: Put): void {
    addBox(put, TILE, [-51.6, -50.4], [TOP, 2.92], [-61.3, -60.12]);
    addBox(put, WHITE, [-51.66, -50.34], [2.92, 2.98], [-61.36, -60.06]);
    for (const x of LIFTS) {
        addBox(put, TILE, [x - 0.32, x + 0.32], [0, 3.16], [-59.66, -59.16]);
        addBox(put, '#8fa3ad', [x - 0.12, x + 0.12], [0.3, 2.9], [-59.7, -59.12]);
        addBox(put, WHITE, [x - 0.36, x + 0.36], [3.16, 3.22], [-59.7, -59.12]);
    }
    const up: Span = [2.7, 2.75];
    for (const x of [-49.92, -49.32]) {
        addBox(put, WHITE, [x - 0.03, x + 0.03], up, [-77.2, -59.7]);
        for (let z = -77.1; z < -59.6; z += 1.74) {
            addBox(put, WHITE, [x - 0.025, x + 0.025], [TOP, 2.7], [z - 0.025, z + 0.025]);
        }
    }
    for (let z = -77; z < -59.7; z += 0.43) {
        addBox(put, WHITE, [-49.89, -49.35], [2.71, 2.74], [z - 0.02, z + 0.02]);
    }
    addBox(put, '#c9605c', [-49.72, -49.52], [2.67, 2.72], [-76, -62.4]);
}

export function addParkingStructures(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    DECKS.forEach((deck) => addDeck(put, deck));
    RAMPS.forEach((ramp) => addRamp(put, ramp));
    addLinks(put);
    STAIRS.forEach(([x, z]) => addStairs(put, x, z, TOP));
    addCorner(put);
    ESCALATORS.forEach((escalator) => addEscalator(put, escalator));
    addRotunda(pieces);
    addFootbridge(put);
    addWalkDown(put);
    addGateShade(put);
}

const walkDown = (line: readonly Point[]): Flat => [
    ...line.flatMap(([x, , z]) => [x - 0.3, z]),
    ...line.toReversed().flatMap(([x, , z]) => [x + 0.3, z]),
];

// The trough of a moving stair and the struts of its roof, which reach out past its sides and foot.
function escalatorFootprint({ from: [fx, fz], to: [tx, tz], width }: Escalator): Flat {
    const long = Math.hypot(tx - fx, tz - fz);
    const [ox, oz] = [((tz - fz) / long) * width * 0.62, ((fx - tx) / long) * width * 0.62];
    const [endX, endZ] = [tx + (tx - fx) * 0.07, tz + (tz - fz) * 0.07];
    return [fx - ox, fz - oz, fx + ox, fz + oz, endX + ox, endZ + oz, endX - ox, endZ - oz];
}

export const parkingFootprints = (): readonly Flat[] => [
    ...DECKS.flatMap(({ solid }) => solid.map(([x, z]) => rectangle(x, z).flat())),
    ...DECKS.flatMap(columnsOf).map(([x, z]) => circle(x, z, 0.07)),
    ...SHADE_POSTS.map(([x, z]) => circle(x, z, 0.05)),
    ...ESCALATORS.map(escalatorFootprint),
    ...LIFTS.map((x) => rectangle([x - 0.32, x + 0.32], [-59.7, -59.12]).flat()),
    walkDown(WALK_DOWN.slice(0, -1)),
];
// Guests may step off the end of the footbridge, but nothing may grow through it.
export const parkingCovers = (): readonly Flat[] => [
    ...parkingFootprints(),
    walkDown(WALK_DOWN),
    // The eaves over the corner by Disneyland Drive
    rectangle([-49.6, -49.15], [-77.25, -59.6]).flat(),
];

// The bays on the roofs lean, as the marks on the aerial photograph do.
const [BAY, LEAN] = [0.33, -0.52];

export interface Parked {
    readonly at: Point;
    readonly turn: number;
}

// The structures that stand on this map.
export function decksOn(map: ResortMap): readonly Deck[] {
    const stands = standingOn(map);
    return DECKS.filter(({ x, z }) => stands((x[0] + x[1]) / 2, (z[0] + z[1]) / 2));
}

// Every bay on the open roofs.
export const roofBays = (map: ResortMap): readonly Parked[] =>
    decksOn(map).flatMap((deck) =>
        deck.rows.flatMap((z, row) => {
            const long = deck.x[1] - deck.x[0] - 3.4;
            // The lift hall takes the end of the last rows
            const kept = long - (z > -62 && z < -60 ? 1.4 : 0);
            return Array.from({ length: Math.floor(kept / BAY) }, (_, i): Parked => {
                const at: Point = [deck.x[0] + 1.7 + i * BAY, roofOf(deck) + 0.02, z];
                return { at, turn: LEAN + (row % 2 ? Math.PI : 0) };
            });
        }),
    );

// Without the undersides, which thousands of cars would draw for nobody to see.
export function parkedShape(): BufferGeometry {
    const shape = carBody().scale(0.8, 0.9, 0.74);
    const normal = shape.getAttribute('normal');
    const corners = Array.from(shape.getIndex()?.array ?? []);
    shape.setIndex(corners.filter((corner) => normal.getY(corner) > -0.5));
    return shape;
}
