import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { addDeck, deckLine, evenly, pairsAcross } from './raised-deck';
import type { RaisedWay } from './raised-ways';
import { addBoulder } from './rock-shapes';
import { band } from './shapes';
import { addTimber, mitred, raise } from './timber';
import { COVERED_BRIDGE, LOG_DECK, QUAY_WALK, SINGLES_BRIDGE } from './waterfront-ways';

type Spot = readonly [x: number, z: number];

const STEEL = '#5a5e66';
const [LOG, DARK_LOG] = ['#6e4630', '#5a3a26'];

const SINGLES_POSTS = [0.35, 0.68];
const COVERED_POSTS = [0.22, 0.44, 0.84];
const LOG_POSTS = [0.31, 0.69];
// Outside the rail, where nobody walks.
const OUTSIDE = 0.03;

const spotsOf = (way: RaisedWay, shares: readonly number[], inset = OUTSIDE): readonly Spot[] =>
    pairsAcross(way, shares, inset).map(([x, z]): Spot => [x, z]);

// Two steel bridges with picket rails in the Incredicoaster's queue, one of them under a roof.
function addQueueBridges(put: Put): void {
    const look = {
        deck: '#8e9498',
        side: STEEL,
        fence: { colour: STEEL, height: 0.13, bars: 2, gap: 0.17, thick: 0.008 },
    };
    addDeck(put, SINGLES_BRIDGE, { ...look, lift: 0.002, open: [[-15.42, 48.28, 0.22]] });
    addDeck(put, COVERED_BRIDGE, { ...look, lift: 0.002, open: [[-13.6, 51.52, 0.24]] });
    for (const [x, z] of spotsOf(SINGLES_BRIDGE, SINGLES_POSTS)) {
        put(new BoxGeometry(0.028, 0.24, 0.028), STEEL, [x, 0.12, z]);
    }
    for (const [x, z] of spotsOf(COVERED_BRIDGE, COVERED_POSTS)) {
        put(new BoxGeometry(0.028, 0.68, 0.028), STEEL, [x, 0.34, z]);
    }
    const roof = raise(deckLine(COVERED_BRIDGE).slice(1, -1), 0.34);
    const [left, right] = [0.19, -0.19].map((out) => mitred(roof, out));
    if (!left || !right) return;
    const ridge = raise(roof, 0.05);
    put(band(left, ridge), '#8fb6c8', [0, 0, 0]);
    put(band(ridge, right), '#8fb6c8', [0, 0, 0]);
    put(band(right, left), STEEL, [0, 0, 0]);
}

// A concrete walk on a wall of stone, with blue-grey rails between stone posts.
function addQuay(put: Put): void {
    addDeck(put, QUAY_WALK, {
        deck: '#c9c2b4',
        side: '#a39a8a',
        thick: 0.1,
        fence: { colour: '#7189a0', height: 0.11, bars: 2, gap: 0.16, thick: 0.009 },
    });
    for (const side of [1, -1]) {
        const edge = mitred(deckLine(QUAY_WALK), side * (QUAY_WALK.width / 2));
        for (const [x, y, z] of evenly(edge, 0.8)) {
            put(new BoxGeometry(0.05, y + 0.14, 0.05), '#b8ae9c', [x, (y + 0.14) / 2, z]);
            put(new BoxGeometry(0.065, 0.02, 0.065), '#d6cfc0', [x, y + 0.15, z]);
        }
    }
}

// Heavy logs on log posts, high enough for the paths below to run on under them.
function addLogDeck(put: Put): void {
    addDeck(put, LOG_DECK, {
        deck: '#8a6a4a',
        side: DARK_LOG,
        thick: 0.05,
        fence: { colour: LOG, height: 0.14, bars: 2, gap: 0.24, thick: 0.02 },
    });
    const line = deckLine(LOG_DECK);
    for (const side of [1, -1]) {
        const beam = raise(mitred(line, side * (LOG_DECK.width / 2 - 0.03)), -0.05);
        beam.slice(1).forEach((to, i) => addTimber(put, DARK_LOG, beam[i] ?? to, to, 0.05));
    }
    const posts = spotsOf(LOG_DECK, LOG_POSTS);
    posts.forEach(([x, z], i) => {
        put(new CylinderGeometry(0.028, 0.034, 0.62, 7), LOG, [x, 0.31, z]);
        const other = posts[i + 1];
        if (i % 2 || !other) return;
        addTimber(put, DARK_LOG, [x, 0.32, z], [other[0], 0.32, other[1]], 0.045);
        // A little red flag on a tall pole at each end
        put(new CylinderGeometry(0.008, 0.01, 0.5, 5), '#b9b2a4', [x, 0.86, z]);
        put(new BoxGeometry(0.13, 0.07, 0.008), '#b3382e', [x + 0.07, 1.06, z]);
    });
}

// The edge of the sand, first along the water and then along the garden behind it.
export const BEACH_SHORE: readonly Spot[] = [
    [-31.45, 33.35],
    [-31.62, 34.1],
    [-31.92, 34.52],
    [-31.92, 36],
    [-31.62, 36.2],
    [-32, 36.68],
    [-32.3, 36.38],
    [-33.08, 36.28],
    [-33.6, 35.65],
    [-32.95, 35],
    [-32.62, 34.2],
    [-32.1, 33.4],
];
const SHORE_ROCKS: readonly (readonly [number, number, number])[] = [
    [-31.9, 36.42, 0.17],
    [-32.12, 36.22, 0.12],
    [-31.72, 36.2, 0.1],
    [-32.7, 36.2, 0.11],
    [-33.2, 36.05, 0.12],
    [-32.02, 34.72, 0.09],
    [-32.02, 35.35, 0.07],
];
const BEACH_ROCK = { side: '#a88c70', ledge: '#b89c7e', shade: '#94785e' };
const BEACH_POSTS: readonly Spot[] = [
    [-32.35, 36.2],
    [-32.45, 36.24],
    [-32.95, 36.16],
    [-33.02, 36.08],
];

function addBeach(put: Put): void {
    for (const [x, z, size] of SHORE_ROCKS) {
        addBoulder(put, [x, z], size, BEACH_ROCK);
    }
    BEACH_POSTS.forEach(([x, z], i) => {
        const high = i % 2 ? 0.1 : 0.14;
        put(new CylinderGeometry(0.022, 0.024, high, 6), '#6a4c36', [x, high / 2, z]);
    });
}

export function addWaterside(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addQueueBridges(put);
    addQuay(put);
    addLogDeck(put);
    addBeach(put);
}

export const watersideFootprints = (): readonly Flat[] => [
    ...[
        ...spotsOf(SINGLES_BRIDGE, SINGLES_POSTS),
        ...spotsOf(COVERED_BRIDGE, COVERED_POSTS),
        ...spotsOf(LOG_DECK, LOG_POSTS),
        ...BEACH_POSTS,
    ].map(([x, z]) => circle(x, z, 0.035)),
    ...SHORE_ROCKS.map(([x, z, size]) => circle(x, z, size)),
];

// The deck of logs and the roof of the covered bridge, for the trees beside them.
export const watersideRoofs = (): readonly Flat[] =>
    [COVERED_BRIDGE, LOG_DECK].flatMap(({ line, width }) =>
        line.slice(1).map((to, i) => {
            const [[ax, az], [bx, bz]] = [line[i] ?? to, to];
            const length = Math.hypot(bx - ax, bz - az);
            const half = width / 2 + 0.08;
            const [sx, sz] = [((bz - az) / length) * half, ((ax - bx) / length) * half];
            return [ax + sx, az + sz, bx + sx, bz + sz, bx - sx, bz - sz, ax - sx, az - sz];
        }),
    );
