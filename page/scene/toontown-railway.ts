import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { WALL } from './architecture';
import type { Flat, ResortMap } from '../map/types';
import { TOON_RISE } from './embankment';
import { circle, placed } from './outline';
import { type Pieces, type Put } from './pieces';
import { railroadCurve } from './railroad-line';
import { climb, DEPOT_PLATFORM } from './raised-ways';
import { addBoulder } from './rock-shapes';
import { band, wedge } from './shapes';
import {
    addPlanks,
    addTimber,
    alongLine,
    beside,
    mitred,
    raise,
    spaced,
    type Line,
    type Point,
} from './timber';

type RailroadMap = Pick<ResortMap, 'railroad'>;

const [CONCRETE, STONE, MORTAR, CAP] = ['#b8b49c', '#a89878', '#8d7d60', '#e6ddc2'];
const [WHITE, RED, TIES] = ['#f0eee6', '#b0392f', '#4a3c30'];
const [GRASS, SCRUB] = ['#6f8f45', '#7a8450'];
const POST = '#2f6f85';
// The rails are drawn round the middle of the track.
const BELOW_RAILS = 0.075;
const WIDE = 0.42;

// Where the line runs: a covered cutting, a bank, the bridge over the way in, and a viaduct.
export const MOUND = { west: -8.2, east: -4 } as const;
export const SPAN = { west: 5.92, east: 7.32 } as const;
// Where the western ramp has climbed as high as the terrace.
const TERRACE = 1.65;
// Where that ramp begins to run beside the track.
const RAMP = 0.85;
const PARTS = [
    { kind: 'bank', west: -2.9, east: TERRACE },
    { kind: 'terrace', west: TERRACE, east: SPAN.west },
    { kind: 'bridge', west: SPAN.west, east: SPAN.east },
    { kind: 'viaduct', west: SPAN.east, east: 11.5 },
    { kind: 'bank', west: 11.5, east: 14.9 },
] as const;

function trackLine({ railroad }: RailroadMap): Line {
    const curve = railroadCurve(railroad);
    const steps = Math.ceil(curve.getLength() / 0.32);
    return curve
        .getSpacedPoints(steps)
        .map(({ x, y, z }): Point => [x, y - BELOW_RAILS, z])
        .filter(([x, , z]) => z < -60 && x > -9 && x < 16)
        .sort((a, b) => a[0] - b[0]);
}

// The part of the track between two places, with a point exactly at each.
function between(line: Line, west: number, east: number): Line {
    const at = (x: number): Point[] => {
        const i = line.findIndex((point) => point[0] >= x);
        const [a, b] = [line[i - 1], line[i]];
        if (!a || !b) return [];
        const share = (x - a[0]) / (b[0] - a[0]);
        return [[x, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share]];
    };
    return [...at(west), ...line.filter(([x]) => x > west && x < east), ...at(east)];
}

const ground = (line: Line): Line => line.map(([x, , z]) => [x, -0.02, z]);

// An upright face between two lines, seen from both sides.
function addFace(put: Put, colour: string, upper: Line, lower: Line): void {
    put(band(upper, lower), colour, [0, 0, 0]);
    put(band(lower, upper), colour, [0, 0, 0]);
}

function addBank(put: Put, line: Line): void {
    const [left, right] = [beside(line, 0.19), beside(line, -0.19)];
    put(band(right, left), '#8a7a64', [0, 0, 0]);
    put(band(left, ground(beside(line, 0.44))), GRASS, [0, 0, 0]);
    put(band(ground(beside(line, -0.44)), right), GRASS, [0, 0, 0]);
}

// How far the deck of the terrace and of the bridge reaches, where north of the track is positive.
const [NORTH_EDGE, SOUTH_EDGE] = [0.24, -0.46];

function addTerrace(put: Put, line: Line): void {
    const [north, south] = [beside(line, NORTH_EDGE), beside(line, SOUTH_EDGE)];
    put(band(south, north), '#a39f8c', [0, 0, 0]);
    addFace(put, STONE, south, ground(south));
    addFace(put, STONE, north, ground(north));
    for (const edge of [north, south]) addPlanks(put, CAP, raise(edge, 0.02), 0.07, 0.04);
}

function addDeck(put: Put, line: Line, [north, south]: readonly [number, number]): void {
    const middle = beside(line, (north + south) / 2);
    addPlanks(put, CONCRETE, middle, north - south, 0.09);
    addPlanks(put, '#a39f8c', raise(beside(line, south), 0.05), 0.05, 0.13);
    addPlanks(put, '#a39f8c', raise(beside(line, north), 0.05), 0.05, 0.13);
}

// White pickets between red posts.
function addPickets(put: Put, line: Line): void {
    spaced(line, 0.42).forEach(([x, y, z]) => {
        put(new CylinderGeometry(0.016, 0.016, 0.16, 4, 1, true), RED, [x, y + 0.08, z]);
    });
    spaced(line, 0.095).forEach(([x, y, z]) => {
        put(new CylinderGeometry(0.014, 0.014, 0.11, 3, 1, true), WHITE, [x, y + 0.065, z]);
    });
    for (const [up, colour] of [
        [0.015, WHITE],
        [0.13, RED],
    ] as const) {
        alongLine(raise(line, up), (from, to) => addTimber(put, colour, from, to, 0.016));
    }
}

function addPier(put: Put, [x, , z]: Point, turn: number): void {
    const tall = TOON_RISE + 0.24;
    const turned = (piece: { rotation: { y: number } }) => {
        piece.rotation.y = turn;
    };
    put(new BoxGeometry(0.2, tall, 0.2), STONE, [x, tall / 2, z], turned);
    // Rough stones that stand a little proud of the pier
    [0.06, 0.2, 0.33, 0.47, 0.6].forEach((y, i) => {
        const size = 0.212 + (i % 2) * 0.008;
        put(new BoxGeometry(size, 0.05, size), i % 2 ? MORTAR : '#b8a888', [x, y, z], turned);
    });
    put(new BoxGeometry(0.26, 0.05, 0.26), CAP, [x, tall + 0.02, z], turned);
    put(new CylinderGeometry(0.014, 0.022, 0.14, 6), POST, [x, tall + 0.11, z]);
    put(new SphereGeometry(0.045, 8, 6), '#fbf6e6', [x, tall + 0.21, z]);
}

// The scalloped awning over the platform, on thin red posts.
function addAwning(put: Put, line: Line): void {
    const roof = raise(beside(line, -0.375), 0.44);
    alongLine(spaced(roof, 0.16), (from, to) => {
        const stripe = Math.round((from[0] + 20) / 0.16) % 2 ? '#d9c9a0' : '#9a4a3a';
        addTimber(put, stripe, from, to, 0.34, 0.03);
        const [low, high] = [beside([from, to], 0.17), beside([from, to], -0.17)];
        for (const [a, b] of [low, high]) {
            if (a && b)
                addTimber(
                    put,
                    stripe,
                    [a[0], a[1] - 0.03, a[2]],
                    [b[0], b[1] - 0.03, b[2]],
                    0.012,
                    0.05,
                );
        }
    });
    spaced(beside(line, -0.44), 0.62).forEach(([x, y, z]) => {
        // Guests turn down to the street here
        if (x > 5.3 && x < 5.7) return;
        put(new BoxGeometry(0.018, 0.44, 0.018), RED, [x, y + 0.22, z]);
    });
}

// The land's sign on the south face of the bridge, with a plain board instead of its lettering.
function addSign(pieces: Pieces, line: Line): void {
    const [a, b] = [line[0], line.at(-1)];
    if (!a || !b) return;
    const turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    const [middle] = beside([a, b], SOUTH_EDGE - 0.05).map(([x, y, z]) => [x, y, z] as const);
    if (!middle) return;
    const [x, z] = [middle[0] + (b[0] - a[0]) / 2, middle[2] + (b[2] - a[2]) / 2];
    const put = pieces.group(x, z, 1, { turn, base: middle[1] + 0.02 });
    put(new BoxGeometry(0.62, 0.2, 0.03), '#f2d45c', [0, 0.05, 0]);
    put(
        new CylinderGeometry(0.2, 0.2, 0.03, 14, 1, false, 0, Math.PI)
            .rotateX(-Math.PI / 2)
            .rotateZ(Math.PI / 2),
        '#f2d45c',
        [0, 0.14, 0],
    );
    put(new BoxGeometry(0.5, 0.075, 0.02), '#2f6fa8', [0, 0.06, 0.016]);
    put(new BoxGeometry(0.3, 0.045, 0.02), RED, [0, 0.17, 0.016]);
    put(new BoxGeometry(0.28, 0.05, 0.03), RED, [0, -0.08, 0]);
    for (const side of [-1, 1]) {
        put(new SphereGeometry(0.05, 8, 6), '#c8403a', [side * 0.2, 0.25, 0]);
        const lamp = new CylinderGeometry(0.03, 0.03, 0.012, 8).rotateX(Math.PI / 2);
        put(lamp, '#ffd98a', [side * 0.2, 0.245, 0.048], undefined, WALL.neon);
        put(new CylinderGeometry(0.045, 0.045, 0.05, 10).rotateX(Math.PI / 2), CAP, [
            side * 0.33,
            0.14,
            0,
        ]);
        put(new CylinderGeometry(0.045, 0.045, 0.05, 10).rotateX(Math.PI / 2), CAP, [
            side * 0.33,
            -0.04,
            0,
        ]);
    }
}

// The small station house behind the platform.
export const DEPOT = { x: 3.42, z: -62.98, turn: -0.225 } as const;

function addDepot(pieces: Pieces): void {
    const put = pieces.group(DEPOT.x, DEPOT.z, 1, { turn: DEPOT.turn });
    put(new BoxGeometry(1.1, 0.5, 0.3), STONE, [0, 0.25, 0]);
    put(new BoxGeometry(1.04, 0.3, 0.28), '#f0e2c4', [0, 0.65, 0]);
    put(new BoxGeometry(1.1, 0.04, 0.32), RED, [0, 0.52, 0]);
    put(wedge(0.42, 0.2, 1.2).rotateY(Math.PI / 2), '#a8485a', [0, 0.8, 0]);
    for (const x of [-0.36, 0, 0.36]) {
        for (const z of [-0.142, 0.142])
            put(new BoxGeometry(0.16, 0.16, 0.012), '#2f6b50', [x, 0.66, z]);
    }
}

// The ways up to the platform at both its ends.
function addPlatformRamps(put: Put): void {
    const { line, width } = DEPOT_PLATFORM;
    const flat = spaced(
        line.map(([x, z]): Point => [x, 0, z]),
        0.13,
    );
    let along = 0;
    const lengths = flat.map((point, i) => {
        const before = flat[i - 1] ?? point;
        return (along += Math.hypot(point[0] - before[0], point[2] - before[2]));
    });
    const deck: Line = flat.map(([x, , z], i) => [
        x,
        climb(DEPOT_PLATFORM, lengths[i] ?? 0, along),
        z,
    ]);
    const [left, right] = [mitred(deck, width / 2), mitred(deck, -width / 2)];
    put(band(right, left), '#c4bda4', [0, 0.012, 0]);
    addFace(put, STONE, left, ground(left));
    addFace(put, STONE, right, ground(right));
    for (const side of [-1, 1]) {
        const edge = raise(mitred(deck, side * (width / 2 - 0.01)), 0.11);
        for (const rail of [edge.slice(0, 8), edge.slice(-9)]) {
            alongLine(rail, (from, to) => addTimber(put, RED, from, to, 0.013));
        }
    }
}

// The planted hill that covers the track west of the land.
function addMound(put: Put, line: Line): void {
    const covered = spaced(between(line, MOUND.west, MOUND.east), 0.42);
    const last = covered.length - 1;
    const profile = [
        [-1.08, 0],
        [-0.72, 0.5],
        [-0.3, 0.76],
        [0.3, 0.78],
        [0.66, 0.52],
        [0.98, 0],
    ] as const;
    const ridges = profile.map(([side, up]) =>
        beside(covered, side).map(([x, , z], i): Point => {
            const lump = up && 0.09 * Math.sin(i * 1.7 + side * 5);
            const end = up && (i === 0 || i === last) ? -0.08 : 0;
            return [x, up ? up + lump + end : -0.02, z];
        }),
    );
    ridges.slice(1).forEach((ridge, i) => {
        const before = ridges[i];
        if (before) put(band(before, ridge), i % 2 ? SCRUB : GRASS, [0, 0, 0]);
    });
    addMouths(put, covered, ridges);
    covered.slice(1, -1).forEach(([x, , z], i) => {
        const side = i % 2 ? 0.55 : -0.5;
        const [px, pz] = [x + side * 0.3, z + side];
        if (i % 3 === 0) return addBoulder(put, [px, pz], 0.24, undefined, 0.5);
        put(new SphereGeometry(0.2, 6, 4), i % 2 ? '#4f7a3a' : '#5e8a3a', [px, 0.68, pz]);
    });
}

function addMouths(put: Put, covered: Line, ridges: readonly Line[]): void {
    for (const [i, next] of [
        [0, 1],
        [covered.length - 1, covered.length - 2],
    ] as const) {
        const [at, inner] = [covered[i], covered[next]];
        if (!at || !inner) continue;
        const rim = ridges.flatMap((ridge) => ridge[i] ?? []);
        const corners = ridges.map((_, k): Point => [
            rim[k * 3] ?? 0,
            rim[k * 3 + 1] ?? 0,
            rim[k * 3 + 2] ?? 0,
        ]);
        addFace(
            put,
            SCRUB,
            corners,
            corners.map(([x, , z]): Point => [x, -0.02, z]),
        );
        const turn = Math.atan2(at[0] - inner[0], at[2] - inner[2]);
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        const place = (out: number, aside: number, y: number) =>
            [at[0] + sin * out + cos * aside, y, at[2] + cos * out - sin * aside] as const;
        const turned = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = turn;
        };
        put(new BoxGeometry(0.42, 0.5, 0.03), '#15110d', place(0.01, 0, 0.25), turned);
        for (const side of [-0.27, 0.27]) {
            put(new BoxGeometry(0.12, 0.56, 0.14), STONE, place(0.03, side, 0.28), turned);
        }
        put(new BoxGeometry(0.7, 0.12, 0.16), CAP, place(0.03, 0, 0.6), turned);
    }
}

export function addToontownRailway(pieces: Pieces, map: RailroadMap): void {
    const put = pieces.group(0, 0);
    const line = trackLine(map);
    const whole = between(line, PARTS[1].west, PARTS[3].east);
    addPlanks(put, TIES, raise(whole, 0.015), 0.24, 0.03);
    for (const { kind, west, east } of PARTS) {
        const part = between(line, west, east);
        if (kind === 'bank') addBank(put, part);
        else if (kind === 'terrace') addTerrace(put, part);
        else if (kind === 'bridge') addDeck(put, part, [NORTH_EDGE, SOUTH_EDGE]);
        else addViaduct(put, part);
    }
    const bridge = between(line, SPAN.west, SPAN.east);
    const turn = -0.24;
    for (const end of [bridge[0], bridge.at(-1)]) {
        if (!end) continue;
        for (const [x, y, z] of piersAt(bridge, end)) addPier(put, [x, y, z], turn);
    }
    for (const edge of [NORTH_EDGE, SOUTH_EDGE]) addPickets(put, beside(bridge, edge));
    addPickets(put, beside(between(line, 1.4, SPAN.west), NORTH_EDGE));
    addAwning(put, between(line, 1.7, SPAN.east));
    addSign(pieces, bridge);
    addDepot(pieces);
    addPlatformRamps(put);
    addMound(put, line);
}

// The two piers at one end of the bridge, just outside its rails.
function piersAt(bridge: Line, end: Point): Line {
    const i = bridge.indexOf(end);
    return [NORTH_EDGE + 0.08, SOUTH_EDGE - 0.1].flatMap((side) => {
        const point = beside(bridge, side)[i];
        return point ? [point] : [];
    });
}

function addViaduct(put: Put, line: Line): void {
    addDeck(put, line, [WIDE / 2 + 0.03, -WIDE / 2 - 0.03]);
    for (const side of [-1, 1])
        addPickets(put, raise(beside(line, side * (WIDE / 2 + 0.02)), 0.02));
    for (const [x, y, z] of spaced(line, 1).slice(1)) {
        put(new BoxGeometry(0.2, y - 0.06, 0.4), STONE, [x, (y - 0.06) / 2, z], (pier) => {
            pier.rotation.y = -0.23;
        });
    }
}

const strip = (line: Line, north: number, south: number): Flat =>
    [...beside(line, north), ...beside(line, south).toReversed()].flatMap(([x, , z]) => [x, z]);

export function toonRailwayFootprints(map: RailroadMap): readonly Flat[] {
    const line = trackLine(map);
    const bridge = between(line, SPAN.west, SPAN.east);
    const [first, last] = [bridge[0], bridge.at(-1)];
    const piers = [first, last].flatMap((end) => (end ? piersAt(bridge, end) : []));
    const solid = PARTS.filter(({ kind }) => kind !== 'bridge').flatMap(({ kind, west, east }) => {
        if (kind !== 'bank') return [strip(between(line, west, east), 0.26, -0.18)];
        // The platform's ramp is laid over the foot of the western bank.
        const open = Math.min(east, Math.max(west, RAMP));
        return [
            strip(between(line, west, east), 0.32, -0.18),
            strip(between(line, west, open === west ? east : open), 0.32, -0.32),
        ];
    });
    return [
        ...solid,
        strip(spaced(between(line, MOUND.west, MOUND.east), 0.42), 0.9, -0.95),
        ...piers.map(([px, , pz]) => circle(px, pz, 0.14)),
        placed(DEPOT, [
            [-0.57, -0.17],
            [0.57, -0.17],
            [0.57, 0.17],
            [-0.57, 0.17],
        ]),
    ];
}
export const toonRailwayRoofs = (map: RailroadMap): readonly Flat[] => [
    strip(between(trackLine(map), SPAN.west, SPAN.east), 0.45, -0.6),
];
