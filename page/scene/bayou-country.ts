import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    Vector2,
    type BufferGeometry,
    type Object3D,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBayouRoofs } from './bayou-roofs';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { toEdge } from './plain-walls';
import { addPoohTrack, poohFootprints, poohRoofs } from './pooh-track';
import { climb, HUNGRY_BEAR_BRIDGE } from './raised-ways';
import { rockStack } from './rock-shapes';
import { slopes, wedge } from './shapes';
import {
    addBents,
    addFence,
    addPlanks,
    addTimber,
    beside,
    spaced,
    type Line,
    type Point,
} from './timber';
import { addUmbrella } from './umbrellas';

// The Hungry Bear's lodge, facing the river, with x running along the bank to the north-west.
export const LODGE = { x: -32.7, z: -39.9, turn: 2.2 } as const;
const DECK = 0.36;
const [SHINGLE, GABLE, SAGE] = ['#9a7a5c', '#8e9a7e', '#8a8e74'];
const [PLANK, POST, STONE] = ['#6e6254', '#5a4a3c', '#9a968c'];
const STRIPES = ['#d9cfa8', '#79a070', '#d9cfa8', '#b8705a'] as const;
const UPPER = { west: -1.1, east: 1.15, back: -0.72, front: 0.62 } as const;
const NORTH = { west: 1.5, east: 2.85, back: 0.3, front: 0.86 } as const;

type Deck = Readonly<Record<'west' | 'east' | 'back' | 'front', number>>;
const cornersOf = ({ west, east, back, front }: Deck) =>
    [
        [west, back],
        [east, back],
        [east, front],
        [west, front],
    ] as const;

// A floor on posts with a rail round it.
function addRaisedDeck(put: Put, deck: Deck, high: number, openWest = false): void {
    const { west, east, back, front } = deck;
    const [wide, deep] = [east - west, front - back];
    const [x, z] = [(west + east) / 2, (back + front) / 2];
    put(new BoxGeometry(wide, 0.045, deep), PLANK, [x, high - 0.022, z]);
    for (const along of [back + 0.04, front - 0.04]) {
        for (const [px, , pz] of spaced(
            [
                [west + 0.04, 0, along],
                [east - 0.04, 0, along],
            ],
            0.42,
        )) {
            put(new BoxGeometry(0.035, high, 0.035), POST, [px, high / 2, pz]);
        }
    }
    const rail: Line = [
        ...(openWest ? [] : ([[west, high, back]] as const)),
        [openWest ? west + 0.3 : west, high, front],
        [east, high, front],
        [east, high, back],
    ];
    addFence(put, rail, { colour: SAGE, height: 0.12, bars: 3, gap: 0.24, thick: 0.013 });
}

function addRoofs(put: Put): void {
    const eaves = DECK + 0.32;
    put(slopes(1.6, 0.46, 1.08, 0.42), SHINGLE, [0.02, eaves + 0.23, -0.1]);
    // Two gables towards the river, one with a white window
    for (const [x, wide, high] of [
        [-0.38, 0.62, 0.4],
        [0.28, 0.46, 0.3],
    ] as const) {
        put(wedge(wide, high, 0.74), SHINGLE, [x, eaves, 0.14]);
        put(wedge(wide * 0.86, high * 0.84, 0.02), GABLE, [x, eaves, 0.515]);
        put(new BoxGeometry(0.15, 0.11, 0.02), '#f0efe8', [x, eaves + high * 0.3, 0.526]);
    }
    // The pavilion at the north end
    put(slopes(0.72, 0.36, 0.72, 0.1), SHINGLE, [0.84, eaves + 0.18, 0.16]);
    const stones = rockStack(
        [
            { y: 0, radius: 0.1 },
            { y: 0.5, radius: 0.085 },
            { y: 0.62, radius: 0.1 },
        ],
        { sides: 7, seed: 4, rough: 0.12, paint: { side: STONE, ledge: '#b0aca0', shade: STONE } },
    );
    put(stones, 'painted', [0.42, eaves + 0.14, -0.12]);
    // The white cupola
    put(new CylinderGeometry(0.075, 0.075, 0.2, 8), '#efeee6', [-0.3, eaves + 0.56, -0.1]);
    put(new CylinderGeometry(0.078, 0.078, 0.09, 8), '#5a6066', [-0.3, eaves + 0.57, -0.1]);
    put(new ConeGeometry(0.105, 0.13, 8), '#8f8a80', [-0.3, eaves + 0.72, -0.1]);
}

// Striped canvas that slopes down towards the river.
function addAwning(
    put: Put,
    [west, east]: readonly [number, number],
    [back, front]: readonly [number, number],
    high: number,
): void {
    const count = Math.round((east - west) / 0.1);
    const wide = (east - west) / count;
    for (let i = 0; i < count; i++) {
        const at = [west + (i + 0.5) * wide, high, (back + front) / 2] as const;
        put(
            new BoxGeometry(wide, 0.014, front - back),
            STRIPES[i % STRIPES.length] ?? PLANK,
            at,
            (canvas) => {
                canvas.rotation.x = 0.16;
            },
        );
    }
}

// Three awnings that step back from the river one after another.
function addNorthAwnings(put: Put): void {
    const wide = (NORTH.east - NORTH.west) / 3;
    for (let i = 0; i < 3; i++) {
        const west = NORTH.west + i * wide;
        const [back, front] = [NORTH.back - 0.02 - i * 0.06, NORTH.front + 0.1 - i * 0.06];
        addAwning(put, [west, west + wide], [back, front], 0.56);
        for (const x of [west + 0.03, west + wide - 0.03])
            for (const z of [NORTH.back + 0.04, NORTH.front - 0.1])
                put(new BoxGeometry(0.03, 0.36, 0.03), SAGE, [x, 0.38, z]);
    }
}

function addLodge(put: Put): void {
    addRaisedDeck(put, UPPER, DECK, true);
    // The kitchen, and the dark dining room below it
    put(new BoxGeometry(1.4, 0.32, 0.5), GABLE, [0.04, DECK + 0.16, -0.36], undefined, WALL.planks);
    put(
        new BoxGeometry(1.8, DECK - 0.05, 0.6),
        '#5b5042',
        [0.1, DECK / 2 - 0.02, -0.34],
        undefined,
        WALL.planks,
    );
    for (const x of [-0.6, -0.15, 0.35, 0.72, 1.08]) {
        put(new BoxGeometry(0.035, 0.32, 0.035), SAGE, [x, DECK + 0.16, 0.44]);
    }
    addRoofs(put);
    addAwning(put, [-0.68, UPPER.east], [0.43, 0.84], DECK + 0.3);
    addRaisedDeck(put, NORTH, 0.22);
    addNorthAwnings(put);
    // The walk between the two decks
    addPlanks(
        put,
        PLANK,
        [
            [UPPER.east, DECK, 0.5],
            [NORTH.west, 0.22, 0.5],
        ],
        0.24,
        0.035,
    );
}

// The six-sided pavilion at the restaurant's river corner, as it is mapped.
export const PAVILION = { x: -31.97, z: -38.87, radius: 0.62, turn: 0.53 } as const;
const COPPER = '#92705a';
const OPEN_SIDES: ReadonlySet<number> = new Set([2, 3, 4]);

// A tent of six folds, whose edge draws in between its corners.
function foldedRoof(radius: number, top: number, high: number): BufferGeometry {
    const roof = new CylinderGeometry(top, radius, high, 12, 1, true);
    const position = roof.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
        const fold = Math.round((Math.atan2(position.getX(i), position.getZ(i)) * 6) / Math.PI);
        if (position.getY(i) > 0 || fold % 2 === 0) continue;
        position.setXYZ(i, position.getX(i) * 0.7, position.getY(i) + 0.05, position.getZ(i) * 0.7);
    }
    const facets = roof.toNonIndexed();
    facets.computeVertexNormals();
    return facets;
}

function addPavilion(put: Put): void {
    const { radius, turn } = PAVILION;
    const facing = (piece: Object3D) => {
        piece.rotation.y = turn;
    };
    const floor = new CylinderGeometry(radius, radius, 0.05, 6);
    put(floor, PLANK, [0, DECK - 0.021, 0], facing);
    const corner = (i: number, high: number, out = radius - 0.03): Point => {
        const angle = turn + (i * Math.PI) / 3;
        return [Math.sin(angle) * out, high, Math.cos(angle) * out];
    };
    around(6, (_, i) => {
        const [x, , z] = corner(i, 0);
        put(new CylinderGeometry(0.03, 0.036, 0.72, 7), POST, [x, 0.36, z]);
        addTimber(put, SAGE, corner(i, 0.68), corner(i + 1, 0.68), 0.035);
        // Open towards the lodge, and where the bridge arrives
        if (OPEN_SIDES.has(i)) return;
        const rail = { colour: SAGE, height: 0.12, bars: 3, gap: 0.15, thick: 0.013 };
        addFence(put, [corner(i, DECK), corner(i + 1, DECK)], rail);
    });
    put(foldedRoof(radius + 0.14, 0.2, 0.27), COPPER, [0, 0.815, 0], facing);
    put(new CylinderGeometry(0.17, 0.17, 0.07, 6), POST, [0, 0.97, 0], facing);
    put(new ConeGeometry(0.27, 0.15, 6), COPPER, [0, 1.07, 0], facing);
}

// The bridge that winds up to the lodge between green pickets.
export function hungryBearDeck(): Line {
    const { line, ramp } = HUNGRY_BEAR_BRIDGE;
    const flat = spaced(
        line.map(([x, z]) => [x, 0, z]),
        0.14,
    );
    let walked = 0;
    const lengths = flat.map(([x, , z], i) => {
        const [px, , pz] = flat[i - 1] ?? [x, 0, z];
        walked += Math.hypot(x - px, z - pz);
        return walked;
    });
    return flat.map(([x, , z], i) => {
        const along = lengths[i] ?? 0;
        return [x, along < ramp || i ? climb(HUNGRY_BEAR_BRIDGE, along, walked) : 0, z];
    });
}

const toLine = (line: Line, x: number, z: number): number =>
    Math.min(
        ...line.slice(1).map((to, i) => {
            const from = line[i] ?? to;
            return toEdge(x, z, [new Vector2(from[0], from[2]), new Vector2(to[0], to[2])]);
        }),
    );

function addEntryBridge(put: Put): void {
    const deck = hungryBearDeck();
    const { width } = HUNGRY_BEAR_BRIDGE;
    // The lodge's deck meets the bridge at a slant, which would leave a gap in one corner
    const [x, y, z] = deck.at(-1) ?? [0, 0, 0];
    addPlanks(put, PLANK, [...deck, [x - 0.015, y, z - 0.17]], width, 0.035);
    // Straight planks leave a wedge open round the outside of its elbows
    for (const [elbowX, elbowZ] of HUNGRY_BEAR_BRIDGE.line.slice(1, -1)) {
        const elbow = deck.find(([px, , pz]) => Math.hypot(px - elbowX, pz - elbowZ) < 0.08);
        if (!elbow) continue;
        const landing = new CylinderGeometry(width / 2, width / 2, 0.035, 12);
        put(landing, PLANK, [elbow[0], elbow[1] - 0.019, elbow[2]]);
    }
    addBents(put, deck, { colour: POST, width: width * 0.86, gap: 0.4, thick: 0.03 });
    for (const side of [-1, 1]) {
        // Inside a sharp elbow the rail would otherwise fold back across the deck
        const edge = beside(deck, (side * width) / 2).filter(
            ([x, , z]) => toLine(deck, x, z) > width / 2 - 0.01,
        );
        addFence(put, edge, { colour: SAGE, height: 0.12, bars: 3, gap: 0.12, thick: 0.012 });
    }
    // Two log posts with the restaurant's board between them
    const [foot, next] = [deck[0], deck[2]];
    if (!foot || !next) return;
    const [left, right] = [beside([foot, next], 0.24)[0], beside([foot, next], -0.24)[0]];
    if (!left || !right) return;
    for (const [x, , z] of [left, right]) {
        put(new CylinderGeometry(0.032, 0.036, 0.52, 7), POST, [x, 0.26, z]);
    }
    addTimber(put, '#5a4434', [left[0], 0.44, left[2]], [right[0], 0.44, right[2]], 0.02, 0.12);
    addTimber(put, '#efe9da', [left[0], 0.45, left[2]], [right[0], 0.45, right[2]], 0.026, 0.03);
}

// The covered walk between the lodge and the lane.
const UPPER_WALK: Line = [
    [-33.18, 0.38, -36.42],
    [-33.42, 0.38, -36.98],
];

function addUpperWalk(put: Put): void {
    const wide = 0.42;
    addPlanks(put, PLANK, UPPER_WALK, wide, 0.04);
    addBents(put, UPPER_WALK, { colour: POST, width: wide * 0.92, gap: 0.3, thick: 0.03 });
    for (const side of [-1, 1]) {
        const edge = beside(UPPER_WALK, (side * wide) / 2);
        addFence(put, edge, { colour: SAGE, height: 0.12, gap: 0.2, braced: true });
        for (const [x, y, z] of edge) {
            put(new BoxGeometry(0.03, 0.34, 0.03), POST, [x, y + 0.17, z]);
        }
    }
    const [a, b] = UPPER_WALK;
    if (!a || !b) return;
    const turn = Math.atan2(b[0] - a[0], b[2] - a[2]);
    const at = [(a[0] + b[0]) / 2, a[1] + 0.33, (a[2] + b[2]) / 2] as const;
    put(wedge(wide * 1.25, 0.17, 0.74).rotateY(turn), SHINGLE, at);
}

// The canoes' landing: a slot of water between two plank floats along the bank.
export const CANOE_DOCK = {
    from: [-30, -38.8],
    to: [-27.95, -37.46],
    out: [0.546, -0.838],
} as const;

// Where people wait for the canoes.
export const PARASOLS = [
    [-29.42, -38.02, '#a8825a'],
    [-29.12, -37.82, '#a8825a'],
    [-29.62, -38.22, '#a8825a'],
    [-29.72, -37.76, '#5fb0a2'],
    [-30, -37.64, '#5fb0a2'],
] as const;

function addCanoeLanding(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z, colour] of PARASOLS) addUmbrella(put, x, z, colour, 0.17);
    const { from, to, out } = CANOE_DOCK;
    const line = (away: number, high: number): Line => [
        [from[0] + out[0] * away, high, from[1] + out[1] * away],
        [to[0] + out[0] * away, high, to[1] + out[1] * away],
    ];
    addPlanks(put, '#8c8272', line(0.17, 0.09), 0.3, 0.06);
    addPlanks(put, '#d8b13a', line(0.31, 0.096), 0.025, 0.02);
    addPlanks(put, '#8c8272', line(0.66, 0.09), 0.2, 0.06);
    for (const away of [0.06, 0.66]) {
        for (const [x, , z] of spaced(line(away, 0), 0.6)) {
            put(new CylinderGeometry(0.018, 0.022, 0.5, 6), '#6a5a4a', [x, 0.25, z]);
            put(new CylinderGeometry(0.03, 0.03, 0.07, 6), '#c4b089', [x, 0.13, z]);
        }
    }
    for (const share of [0.32, 0.62]) {
        const x = from[0] + (to[0] - from[0]) * share + out[0] * 0.15;
        const z = from[1] + (to[1] - from[1]) * share + out[1] * 0.15;
        addUmbrella(pieces.group(0, 0, 1, { base: 0.09 }), x, z, '#a8825a', 0.16);
    }
}

export function addBayouCountry(pieces: Pieces, { pooh = true } = {}): void {
    const put = pieces.group(0, 0);
    addLodge(pieces.group(LODGE.x, LODGE.z, 1, { turn: LODGE.turn }));
    addEntryBridge(put);
    addUpperWalk(put);
    addCanoeLanding(pieces);
    addBayouRoofs(put);
    addPavilion(pieces.group(PAVILION.x, PAVILION.z));
    if (pooh) addPoohTrack(pieces);
}

export function bayouFootprints(): readonly Flat[] {
    return [
        placed(LODGE, cornersOf(UPPER)),
        placed(LODGE, cornersOf(NORTH)),
        circle(PAVILION.x, PAVILION.z, PAVILION.radius),
        ...PARASOLS.map(([x, z]) => circle(x, z, 0.07)),
        ...poohFootprints(),
    ];
}

export const bayouRoofs = (): readonly Flat[] => [
    circle(PAVILION.x, PAVILION.z, PAVILION.radius + 0.14),
    ...PARASOLS.map(([x, z]) => circle(x, z, 0.17)),
    ...poohRoofs(),
];
