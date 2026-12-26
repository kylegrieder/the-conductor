import { CylinderGeometry, type BufferGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, rectangle, type Span } from './boxes';
import { carBody } from './cars';
import { around, type Pieces, type Put } from './pieces';
import { createRandom, pick } from './random';
import { band } from './shapes';
import { addTimber, type Point } from './timber';

const CONCRETE = '#d9d5cb';
const SHADE = '#3c3e42';
const DECK = '#8b8c8d';
const WHITE = '#f1f0ea';
const TILE = '#e4e2da';
const STOREY = 0.45;

interface Deck {
    readonly name: string;
    readonly x: Span;
    readonly z: Span;
    readonly floors: number;
    // Rows of cars on the open roof, and how many bays from the front stay empty.
    readonly rows: readonly number[];
}

export const DECKS: readonly Deck[] = [
    {
        name: 'north',
        ...{ x: [-84.4, -49.2], z: [-77.1, -61.4] },
        floors: 6,
        rows: [-76.5, -75.1, -74.1, -72.7, -71.7, -70.3, -65.7, -64.3, -63.3, -62],
    },
    {
        name: 'south',
        ...{ x: [-83.1, -58.2], z: [-56.6, -42.5] },
        floors: 6,
        rows: [-55.9, -54.6, -53.6, -52.3, -51.3, -50, -49, -47.7, -46.7, -45.4, -44.4, -43.2],
    },
];
export const roofOf = ({ floors }: Pick<Deck, 'floors'>): number => floors * STOREY;

// Where the trams pass below the first floor.
const UNDERPASSES: readonly { readonly x: Span; readonly z: Span }[] = [
    { x: [-63.4, -58.1], z: [-56.7, -42.4] },
];

// Where the trams' road leaves the southern structure, which its columns stand clear of.
const GATES = [
    [-61.2, -56.5],
    [-58.4, -43.9],
] as const;

// Open floors, each with a solid rail round it, over a dark inside that is set well back.
function addDeck(put: Put, deck: Deck): void {
    const [[west, east], [north, south]] = [deck.x, deck.z];
    const roof = roofOf(deck);
    const open = UNDERPASSES.find(({ x }) => deck.name === 'south' && x[1] < east + 1);
    const ground: Span = [west + 0.5, open ? open.x[0] : east - 0.5];
    const inner: Span = [north + 0.5, south - 0.5];
    addBox(put, SHADE, ground, [0, STOREY], inner);
    addBox(put, SHADE, [west + 0.5, east - 0.5], [STOREY + 0.02, roof - 0.04], inner);
    for (let floor = 1; floor <= deck.floors; floor++) {
        const up = floor * STOREY;
        const top = floor === deck.floors ? up : up + 0.12;
        addBox(put, CONCRETE, [west, east], [up - 0.06, top], [north, south]);
    }
    addBox(
        put,
        DECK,
        [west + 0.08, east - 0.08],
        [roof - 0.02, roof + 0.02],
        [north + 0.08, south - 0.08],
    );
    const rails: readonly (readonly [Span, Span])[] = [
        [
            [west, east],
            [north - 0.01, north + 0.07],
        ],
        [
            [west, east],
            [south - 0.07, south + 0.01],
        ],
        [
            [west - 0.01, west + 0.07],
            [north + 0.07, south - 0.07],
        ],
        [
            [east - 0.07, east + 0.01],
            [north + 0.07, south - 0.07],
        ],
    ];
    rails.forEach(([x, z]) => addBox(put, CONCRETE, x, [roof - 0.03, roof + 0.13], z));
    addColumns(put, deck);
}

function addColumns(put: Put, { x: [west, east], z: [north, south], floors }: Deck): void {
    const top = floors * STOREY - 0.05;
    const post = (x: number, z: number) => {
        if (GATES.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 0.75)) return;
        addBox(put, CONCRETE, [x - 0.05, x + 0.05], [0, top], [z - 0.05, z + 0.05]);
    };
    const across = Math.round((east - west) / 1.8);
    for (let i = 0; i <= across; i++) {
        const x = west + 0.12 + (i / across) * (east - west - 0.24);
        post(x, north + 0.12);
        post(x, south - 0.12);
    }
    const along = Math.round((south - north) / 1.8);
    for (let i = 1; i < along; i++) {
        const z = north + 0.12 + (i / along) * (south - north - 0.24);
        post(west + 0.12, z);
        post(east - 0.12, z);
    }
}

// Two long ramps side by side down the middle, between slotted walls.
function addSpine(put: Put): void {
    const roof = roofOf({ floors: 6 });
    addBox(put, '#4a4c50', [-81, -51.6], [roof, roof + 0.025], [-68, -65.95]);
    const slope = (from: Point, to: Point) => addTimber(put, '#77797b', from, to, 0.7, 0.05);
    slope([-80.6, roof - 0.1, -67.45], [-67, roof + 0.5, -67.45]);
    slope([-67.2, roof + 0.5, -67.45], [-52.2, roof - 0.1, -67.45]);
    slope([-80.6, roof - 0.1, -66.5], [-52.2, roof + 0.06, -66.5]);
    for (const z of [-67.9, -66.98, -66.05]) {
        addBox(put, CONCRETE, [-81, -51.6], [roof, roof + 0.3], [z - 0.035, z + 0.035]);
    }
}

// The long straight ramp that carries cars up from the road to the third floor.
function addEntryRamp(put: Put, line: readonly Point[]): void {
    line.slice(1).forEach((to, i) => {
        const from = line[i];
        if (!from) return;
        addTimber(put, DECK, from, to, 0.95, 0.08);
        const [fx, fy, fz] = from;
        const [tx, ty, tz] = to;
        const rail = (side: number) =>
            addTimber(
                put,
                CONCRETE,
                [fx, fy + 0.08, fz + side],
                [tx, ty + 0.08, tz + side],
                0.05,
                0.2,
            );
        rail(-0.48);
        rail(0.48);
        const post = (share: number) => {
            const [x, y, z] = [
                fx + (tx - fx) * share,
                fy + (ty - fy) * share,
                fz + (tz - fz) * share,
            ];
            if (y > 0.3)
                addBox(put, CONCRETE, [x - 0.08, x + 0.08], [0, y - 0.03], [z - 0.3, z + 0.3]);
        };
        [0.25, 0.75].forEach(post);
    });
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
    { from: [-51.95, -59.8], to: [-53.9, -57.1], top: 1.9, width: 0.62 },
    { from: [-51.7, -59.8], to: [-52.45, -57.65], top: 1.35, width: 0.5 },
    { from: [-51.3, -59.8], to: [-51.5, -58.3], top: 0.75, width: 0.45 },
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
    const put = pieces.group(-55.4, -43.65);
    put(new CylinderGeometry(1.7, 1.7, 0.12, 24), CONCRETE, [0, 0.72, 0]);
    put(new CylinderGeometry(1.5, 1.5, 1.7, 24, 1, true), '#8fb4c2', [0, 1.6, 0]);
    for (const up of [1.2, 1.75]) put(new CylinderGeometry(1.62, 1.62, 0.1, 24), WHITE, [0, up, 0]);
    put(new CylinderGeometry(1.85, 1.75, 0.12, 24), WHITE, [0, 2.48, 0]);
    put(new CylinderGeometry(0.9, 0.9, 0.18, 20), '#c9c5ba', [0, 2.62, 0]);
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
    const [level, line] = [0.78, -55.9] as const;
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
    addTimber(put, DECK, [line, level - 0.04, -37.45], [line, 0.03, -34.6], 0.6, 0.06);
}

// The long shade over the security gates between the two structures.
function addGateShade(put: Put): void {
    addBox(put, WHITE, [-58.1, -57.2], [0.62, 0.68], [-56.3, -48.9]);
    for (let z = -56; z < -48.8; z += 1.15) {
        addBox(put, '#c9cccd', [-57.34, -57.28], [0, 0.62], [z - 0.03, z + 0.03]);
        addBox(put, '#c9cccd', [-58.02, -57.96], [0, 0.62], [z - 0.03, z + 0.03]);
    }
}

export function addParkingStructures(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    DECKS.forEach((deck) => addDeck(put, deck));
    addSpine(put);
    addEntryRamp(put, [
        [-49.1, 1.32, -70.2],
        [-45.4, 0.75, -70.3],
        [-40.6, 0.05, -70.3],
    ]);
    const roof = roofOf({ floors: 6 });
    for (const [x, z] of [
        [-75.4, -61.05],
        [-66.6, -61.05],
        [-83.6, -77.45],
        [-81.2, -56.95],
        [-71, -56.95],
        [-64, -42.15],
        [-78.6, -42.15],
    ] as const) {
        addStairs(put, x, z, roof);
    }
    // The tall tiled lift tower beside the escalators, and the landing they leave from
    addBox(put, TILE, [-55.3, -54.4], [0, 3.5], [-61.38, -60.95]);
    addBox(put, CONCRETE, [-54.2, -49.3], [0.68, 0.78], [-61.4, -59.72]);
    addBox(put, CONCRETE, [-54.2, -49.3], [1.78, 1.88], [-61.4, -59.72]);
    for (const x of [-54.1, -52.8, -51.1, -49.4]) {
        addBox(put, CONCRETE, [x - 0.06, x + 0.06], [0, 1.8], [-59.86, -59.74]);
    }
    ESCALATORS.forEach((escalator) => addEscalator(put, escalator));
    addRotunda(pieces);
    addFootbridge(put);
    addGateShade(put);
}

const box = ({ x, z }: { readonly x: Span; readonly z: Span }): Flat => rectangle(x, z).flat();
export const parkingFootprints = (): readonly Flat[] => DECKS.map(box);

const PAINT = [
    '#ecece8',
    '#c4c7ca',
    '#8d9196',
    '#3a3d42',
    '#26282b',
    '#8c1f1c',
    '#2d4d78',
] as const;
const BAY = 0.31;

export interface Parked {
    readonly at: Point;
    readonly turn: number;
    readonly colour: string;
}

// Cars in the bays of the open roofs, about four in five of which are taken.
export function parkedCars(): readonly Parked[] {
    const random = createRandom(53);
    return DECKS.flatMap((deck) =>
        deck.rows.flatMap((z, row) => {
            const count = Math.floor((deck.x[1] - deck.x[0] - 3.4) / BAY);
            return Array.from({ length: count }, (_, i) => i).flatMap((i): Parked[] => {
                if (random() > 0.8) return [];
                const at: Point = [deck.x[0] + 1.7 + i * BAY, roofOf(deck) + 0.02, z];
                return [{ at, turn: row % 2 ? Math.PI : 0, colour: pick(random, PAINT) }];
            });
        }),
    );
}

export const parkedShape = (): BufferGeometry => carBody().scale(0.8, 0.9, 0.8);
