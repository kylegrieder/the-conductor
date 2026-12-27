import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, type Object3D } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { WALL } from './architecture';
import { HEIGHT_SCALE } from './building-mesh';
import { addDockingBay, dockFootprints } from './docking-bay';
import { circle, contains, edgeDistance, extent, placed, ring } from './outline';
import { addBazaarLanterns, addOutpostRigging } from './outpost-rigging';
import { around, type Pieces, type Put } from './pieces';
import { createRandom } from './random';
import { band, prism } from './shapes';
import { addFence, addPlanks, addTimber, alongLine, beside, spaced, type Line } from './timber';
import { addVillageGate, gateFootprints } from './village-gate';

type Spot = readonly [x: number, z: number];

interface Drum {
    readonly at: Spot;
    readonly radius: number;
    readonly tall: number;
    // How high the dome rises over its drum.
    readonly dome: number;
    readonly metal: string;
    readonly rim?: string;
    // Which way its door looks, for drums that stand on a court.
    readonly door?: number;
}

const [DARK_DOME, SILVER, BROWN, GREY] = ['#6e6a64', '#9a9da0', '#8e7a62', '#82817d'];
const [ADOBE, SAND, STAIN] = ['#bba582', '#ccb492', '#7a6044'];
const [RUST, IRON, HOLLOW, CANVAS] = ['#7a4a32', '#55524c', '#2a241e', '#b8a888'];
const WINE = '#7a2e33';

// The domes of the village, measured on an aerial photograph.
export const DRUMS: readonly Drum[] = [
    { at: [-17.85, -63.5], radius: 1.03, tall: 1.12, dome: 0.5, metal: BROWN, door: -1.9 },
    { at: [-20.5, -61.3], radius: 0.78, tall: 1.02, dome: 0.4, metal: SILVER, door: -1.2 },
    { at: [-15.4, -62.2], radius: 0.5, tall: 0.98, dome: 0.27, metal: GREY, door: 0.3 },
    { at: [-23.1, -58.7], radius: 0.95, tall: 1.12, dome: 0.46, metal: DARK_DOME, door: 1.3 },
    {
        at: [-22.95, -55.7],
        radius: 0.56,
        tall: 0.86,
        dome: 0.3,
        metal: SILVER,
        rim: '#d8cba8',
        door: 2.9,
    },
    { at: [-18.45, -57.4], radius: 0.46, tall: 1.2, dome: 0.26, metal: SILVER },
    { at: [-16.5, -59.3], radius: 0.32, tall: 1.18, dome: 0.17, metal: GREY },
];

function addDrum(put: Put, { radius, tall, dome, metal, rim = SAND, door }: Drum): void {
    const sides = radius > 0.7 ? 20 : 14;
    put(
        new CylinderGeometry(radius * 0.94, radius, tall, sides),
        ADOBE,
        [0, tall / 2, 0],
        undefined,
        WALL.outpost,
    );
    put(new CylinderGeometry(radius, radius * 0.97, 0.08, sides), rim, [0, tall + 0.02, 0]);
    put(new CylinderGeometry(radius * 0.965, radius * 0.97, 0.04, sides), STAIN, [
        0,
        tall - 0.1,
        0,
    ]);
    // Flat panels, because the real domes are sheets of metal
    const cap = new SphereGeometry(1, sides, 4, 0, Math.PI * 2, 0, Math.PI / 2)
        .scale(radius * 0.93, dome, radius * 0.93)
        .toNonIndexed();
    cap.computeVertexNormals();
    put(cap, metal, [0, tall + 0.06, 0]);
    around(8, (angle) => {
        const arc = [0.08, 0.32, 0.62, 0.95].map((lean) => {
            const out = Math.sin((lean * Math.PI) / 2) * radius * 0.94;
            const up = Math.cos((lean * Math.PI) / 2) * dome * 1.03;
            return [Math.sin(angle) * out, tall + 0.06 + up, Math.cos(angle) * out] as const;
        });
        alongLine(arc, (from, to) => addTimber(put, IRON, from, to, 0.022));
    });
    put(new CylinderGeometry(radius * 0.13, radius * 0.17, 0.09, 10), IRON, [
        0,
        tall + dome + 0.08,
        0,
    ]);
    if (door === undefined) return;
    const [sin, cos] = [Math.sin(door), Math.cos(door)];
    const turned = (piece: Object3D) => {
        piece.rotation.y = door;
    };
    put(
        new BoxGeometry(0.34, 0.42, 0.12),
        HOLLOW,
        [sin * radius * 0.96, 0.21, cos * radius * 0.96],
        turned,
    );
    put(new BoxGeometry(0.48, 0.05, 0.2), SAND, [sin * radius, 0.46, cos * radius], turned);
}

type Edge = readonly [from: Spot, to: Spot];
interface Link {
    readonly line: Edge;
    readonly width: number;
    readonly deck: number;
    readonly top: number;
}

// The white covered way between the silver dome and the big brown one.
export const COVERED_LINK: Link = {
    line: [
        [-20.0, -61.72],
        [-18.54, -62.93],
    ],
    width: 0.4,
    deck: 0.62,
    top: 0.96,
};
// The arched walk that springs from the dark dome's drum over the way into the village.
export const ARCHED_WALK: Link = {
    line: [
        [-23.47, -58.02],
        [-23.2, -55.95],
    ],
    width: 0.3,
    deck: 0.62,
    top: 0.76,
};

const level = (line: readonly Spot[], y: number): Line => line.map(([x, z]) => [x, y, z]);

function addCoveredLink(put: Put): void {
    const { line, width, deck, top } = COVERED_LINK;
    const [[x0, z0], [x1, z1]] = line;
    const middle = (deck + top) / 2;
    addTimber(put, SAND, [x0, middle, z0], [x1, middle, z1], width, top - deck);
    addTimber(put, '#dcd8cd', [x0, top + 0.02, z0], [x1, top + 0.02, z1], width + 0.08, 0.05);
    addTimber(put, IRON, [x0, deck - 0.02, z0], [x1, deck - 0.02, z1], width + 0.04, 0.05);
    for (const side of [-1, 1]) {
        const windows = spaced(beside(level(line, middle + 0.02), side * (width / 2 + 0.004)), 0.3);
        windows.slice(1, -1).forEach(([x, y, z]) => {
            put(new BoxGeometry(0.1, 0.12, 0.1), HOLLOW, [x, y, z]);
        });
    }
}

// How high the underside of the arched walk is, by the share of the way along it.
export const archAt = (share: number): number =>
    0.08 + (ARCHED_WALK.deck - 0.14) * Math.sqrt(Math.max(0, 1 - (2 * share - 1) ** 4));

function addArchedWalk(put: Put): void {
    const { line, width, deck, top } = ARCHED_WALK;
    const steps = 12;
    const along = Array.from({ length: steps + 1 }, (_, i) => i / steps);
    const [[x0, z0], [x1, z1]] = line;
    const under: Line = along.map((share) => [
        x0 + (x1 - x0) * share,
        archAt(share),
        z0 + (z1 - z0) * share,
    ]);
    const [left, right] = [beside(under, width / 2), beside(under, -width / 2)];
    const upTo = (edge: Line) => edge.map(([x, , z]) => [x, deck, z] as const);
    put(band(left, upTo(left)), '#b7aa90', [0, 0, 0]);
    put(band(upTo(right), right), '#b7aa90', [0, 0, 0]);
    put(band(right, left), STAIN, [0, 0, 0]);
    const walk = level(line, deck);
    addPlanks(put, '#a89a80', walk, width - 0.02, 0.03);
    for (const side of [-1, 1]) {
        const parapet = beside(level(line, (deck + top) / 2), side * (width / 2));
        const [from, to] = parapet;
        if (from && to) addTimber(put, '#b7aa90', from, to, 0.045, top - deck);
        const ledge = beside(level(line, deck - 0.02), side * (width / 2 + 0.03));
        const [a, b] = ledge;
        if (a && b) addTimber(put, SAND, a, b, 0.05, 0.035);
    }
}

// The bazaar's lattice and torn canvas, over the lane beside the central block.
export const MARKET: readonly (readonly [inner: Spot, outer: Spot])[] = [
    [
        [-20.86, -59.5],
        [-21.3, -58.98],
    ],
    [
        [-20.3, -59.28],
        [-20.92, -58.52],
    ],
    [
        [-19.72, -59.04],
        [-20.36, -58.26],
    ],
    [
        [-19.36, -58.66],
        [-19.86, -57.98],
    ],
];
const LATTICE = 0.7;

function addMarket(put: Put): void {
    const colours = [CANVAS, '#a8957a', '#c4b698'];
    MARKET.forEach(([[ix, iz], [ox, oz]], i) => {
        put(new BoxGeometry(0.035, LATTICE, 0.035), IRON, [ox, LATTICE / 2, oz]);
        addTimber(put, IRON, [ix, LATTICE, iz], [ox, LATTICE, oz], 0.03);
        const next = MARKET[i + 1];
        if (!next) return;
        const [[nx, nz], [px, pz]] = next;
        for (const share of [0, 0.33, 0.67, 1]) {
            const mix = (a: number, b: number) => a + (b - a) * share;
            const from = [mix(ix, ox), LATTICE + 0.02, mix(iz, oz)] as const;
            const to = [mix(nx, px), LATTICE + 0.02, mix(nz, pz)] as const;
            addTimber(put, RUST, from, to, 0.018);
        }
        const sheet = (share: number, sag: number): Line => {
            const mix = (a: number, b: number) => a + (b - a) * share;
            return [
                [mix(ix, ox), LATTICE + 0.05 - sag, mix(iz, oz)],
                [(mix(ix, ox) + mix(nx, px)) / 2, LATTICE - sag, (mix(iz, oz) + mix(nz, pz)) / 2],
                [mix(nx, px), LATTICE + 0.05 - sag, mix(nz, pz)],
            ];
        };
        const [near, far] = i % 2 ? [0.06, 0.62] : [0.36, 0.95];
        const cloth = colours[i % 3] ?? CANVAS;
        put(band(sheet(near, 0), sheet(far, 0)), cloth, [0, 0, 0]);
        put(band(sheet(far, 0.012), sheet(near, 0.012)), cloth, [0, 0, 0]);
        // One under each beam, and one half-way along each of the two middle slats
        const under = (share: number, ahead: number): Spot => {
            const [x0, z0] = [ix + (ox - ix) * share, iz + (oz - iz) * share];
            const [x1, z1] = [nx + (px - nx) * share, nz + (pz - nz) * share];
            return [x0 + (x1 - x0) * ahead, z0 + (z1 - z0) * ahead];
        };
        addBazaarLanterns(put, [under(0.5, 0), under(0.33, 0.5), under(0.67, 0.5)]);
    });
}

// The long white roof with a round end, west of the ship's court.
const LONG_ROOF = { from: [-24.72, -60.92], to: [-23.1, -61.86], radius: 0.8 } as const;

export function longRoofOutline(): readonly Spot[] {
    const { from, to, radius } = LONG_ROOF;
    const ahead = Math.atan2(to[0] - from[0], to[1] - from[1]);
    const edge = (angle: number, [x, z]: Spot): Spot => [
        x + Math.sin(ahead + angle) * radius,
        z + Math.cos(ahead + angle) * radius,
    ];
    const bend = Array.from({ length: 9 }, (_, i) => edge(Math.PI / 2 - (i / 8) * Math.PI, to));
    return [edge(Math.PI / 2, from), ...bend, edge(-Math.PI / 2, from)];
}

function addLongRoof(put: Put): void {
    const outline = longRoofOutline();
    put(prism(outline, [0, 0.92]), SAND, [0, 0, 0], undefined, WALL.outpost);
    const [cx, cz] = [-24, -61.4];
    const spread = outline.map(([x, z]) => [cx + (x - cx) * 1.03, cz + (z - cz) * 1.03] as const);
    put(prism(spread, [0.9, 0.98]), '#dcd8cd', [0, 0, 0]);
    for (const share of [0.15, 0.4, 0.65, 0.9]) {
        const [x, z] = [
            LONG_ROOF.from[0] + (LONG_ROOF.to[0] - LONG_ROOF.from[0]) * share,
            LONG_ROOF.from[1] + (LONG_ROOF.to[1] - LONG_ROOF.from[1]) * share,
        ];
        put(new BoxGeometry(0.22, 0.09, 0.3), '#a9a8a2', [x, 1.02, z], (unit) => {
            unit.rotation.y = 1.05;
        });
    }
}

const VILLAGE = { west: -29, east: -11, north: -66.8, south: -55.8 } as const;

// Low walls round the flat roofs, with the vents, boxes and masts that crowd them.
function addRooftops(put: Put, map: ResortMap): void {
    const { west, east, north, south } = VILLAGE;
    for (const { outline, height, style, holes = [] } of map.buildings) {
        const corners = ring(outline);
        const { x0, x1, z0, z1 } = extent(corners);
        if (style || x0 < west || x1 > east || z0 < north || z1 > south + 1.6) continue;
        const top = height * HEIGHT_SCALE;
        for (const edge of [corners, ...holes.map(ring)]) {
            edge.forEach(({ x, y }, i) => {
                const next = edge[(i + 1) % edge.length];
                if (!next || Math.hypot(next.x - x, next.y - y) < 0.12) return;
                addTimber(put, SAND, [x, top + 0.04, y], [next.x, top + 0.04, next.y], 0.07, 0.1);
            });
        }
        const random = createRandom(Math.round(Math.abs(x0 * 971 + z0 * 577)));
        random();
        const count = Math.min(26, Math.round((x1 - x0) * (z1 - z0) * 0.95));
        for (let i = 0; i < count; i++) {
            const [x, z] = [x0 + random() * (x1 - x0), z0 + random() * (z1 - z0)];
            const kind = random();
            if (!contains(corners, x, z) || edgeDistance(corners, x, z) < 0.18) continue;
            if (holes.some((hole) => contains(ring(hole), x, z))) continue;
            if (DRUMS.some(({ at, radius }) => Math.hypot(at[0] - x, at[1] - z) < radius + 0.12))
                continue;
            addRoofThing(put, [x, top, z], kind);
        }
    }
}

function addRoofThing(put: Put, [x, y, z]: readonly [number, number, number], kind: number): void {
    if (kind < 0.35) {
        put(new BoxGeometry(0.16, 0.12, 0.22), '#8f8b80', [x, y + 0.06, z]);
    } else if (kind < 0.6) {
        put(new CylinderGeometry(0.05, 0.06, 0.16, 7), RUST, [x, y + 0.08, z]);
        put(new ConeGeometry(0.08, 0.05, 7), IRON, [x, y + 0.19, z]);
    } else if (kind < 0.78) {
        put(new CylinderGeometry(0.11, 0.11, 0.17, 9), '#c9bfa8', [x, y + 0.085, z]);
    } else if (kind < 0.9) {
        put(new CylinderGeometry(0.008, 0.012, 0.5, 4), IRON, [x, y + 0.25, z]);
        put(new BoxGeometry(0.14, 0.012, 0.012), IRON, [x, y + 0.4, z]);
    } else {
        put(new BoxGeometry(0.4, 0.2, 0.34), ADOBE, [x, y + 0.1, z]);
        put(new BoxGeometry(0.44, 0.03, 0.38), '#cfc8b8', [x, y + 0.21, z]);
    }
}

const TANKS = [
    [-13.04, -58.47, 0.13, 0.5, '#c9bfa8'],
    [-12.7, -58.36, 0.13, 0.5, '#c9bfa8'],
    [-12.4, -58.1, 0.12, 0.44, '#b8a27c'],
    [-21.72, -57.12, 0.13, 0.72, '#a9a294'],
    [-21.42, -57.02, 0.13, 0.72, '#a9a294'],
] as const;
const UMBRELLAS = [
    [-18.75, -61.12],
    [-18.3, -60.88],
    [-14.55, -60.35],
    [-13.85, -58.75],
] as const;
// The canopy of the stall that sells milk.
const STALL = [-15.64, -59.02] as const;

function addCourtThings(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z, radius, tall, colour] of TANKS) {
        put(new CylinderGeometry(radius, radius, tall, 10), colour, [x, tall / 2, z]);
        put(
            new SphereGeometry(radius, 10, 3, 0, 7, 0, Math.PI / 2),
            colour,
            [x, tall, z],
            (cap) => {
                cap.scale.y = 0.5;
            },
        );
        put(new CylinderGeometry(radius + 0.008, radius + 0.008, 0.03, 10), RUST, [
            x,
            tall * 0.7,
            z,
        ]);
    }
    for (const [x, z] of UMBRELLAS) {
        put(new CylinderGeometry(0.01, 0.012, 0.3, 4), IRON, [x, 0.15, z]);
        put(new ConeGeometry(0.2, 0.09, 6), WINE, [x, 0.32, z]);
    }
    const stall = pieces.group(...STALL, 1, { turn: -1.05 });
    stall(new BoxGeometry(0.46, 0.2, 0.18), '#6f8f8c', [0, 0.1, -0.1]);
    for (const x of [-0.23, 0.23]) {
        for (const z of [-0.2, 0.2]) addTimber(stall, IRON, [x, 0, z], [x, 0.44, z], 0.025);
    }
    addTimber(stall, CANVAS, [0, 0.47, -0.27], [0, 0.42, 0.29], 0.58, 0.025);
}

const BANNERS = { x: -12.79, z: -60.04, turn: -0.72 } as const;
// The First Order's banner on the wall beside its shuttle.
function addBanners(pieces: Pieces): void {
    const put = pieces.group(BANNERS.x, BANNERS.z, 1, { turn: BANNERS.turn });
    put(new BoxGeometry(0.62, 0.5, 0.02), '#b01e1a', [0, 0.36, 0.03]);
    for (const y of [0.12, 0.6]) put(new BoxGeometry(0.7, 0.024, 0.05), IRON, [0, y, 0.03]);
    // Pairs of cylinders on brackets at either side
    for (const x of [-0.47, -0.39, 0.39, 0.47])
        put(new CylinderGeometry(0.03, 0.03, 0.24, 7), '#7a7e90', [x, 0.4, 0.035]);
    const rail = pieces.group(-12.5, -58.9, 1, { turn: 0.3 });
    // Red lamps along the edge of the shuttle's platform
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6])
        rail(
            new BoxGeometry(0.035, 0.03, 0.035),
            '#ff3030',
            [x, 0.128, 0.72],
            undefined,
            WALL.neon,
        );
    const front: Line = [
        [-0.8, 0, 0.72],
        [0.8, 0, 0.72],
    ];
    addFence(rail, front, { colour: IRON, height: 0.12, gap: 0.4 });
}

export function addBlackSpireOutpost(pieces: Pieces, map: ResortMap): void {
    const put = pieces.group(0, 0);
    DRUMS.forEach((drum) => addDrum(pieces.group(...drum.at), drum));
    addCoveredLink(put);
    addArchedWalk(put);
    addMarket(put);
    addLongRoof(put);
    addRooftops(put, map);
    addDockingBay(pieces);
    addVillageGate(pieces);
    addCourtThings(pieces);
    addBanners(pieces);
    addOutpostRigging(pieces);
}

export const outpostFootprints = (): readonly Flat[] => [
    ...DRUMS.map(({ at: [x, z], radius, door }) => circle(x, z, radius + (door ? 0.12 : 0.02))),
    longRoofOutline().flat(),
    ...TANKS.map(([x, z, radius]) => circle(x, z, radius)),
    ...MARKET.map(([, [x, z]]) => circle(x, z, 0.04)),
    circle(-12.5, -58.9, 0.85),
    placed(BANNERS, [
        [-0.54, -0.05],
        [0.54, -0.05],
        [0.54, 0.07],
        [-0.54, 0.07],
    ]),
    placed({ x: STALL[0], z: STALL[1], turn: -1.05 }, [
        [-0.26, -0.23],
        [0.26, -0.23],
        [0.26, 0.02],
        [-0.26, 0.02],
    ]),
    circle(-15.58, -59.32, 0.03),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.03)),
    circle(-16.86, -61.29, 0.07),
    ...dockFootprints(),
    ...gateFootprints(),
];

// Roofs and bridges that guests walk under.
export const outpostRoofs = (): readonly Flat[] => [
    ...[COVERED_LINK, ARCHED_WALK].map(({ line, width }) => {
        const flat = level(line, 0);
        const [left, right] = [beside(flat, width / 2 + 0.05), beside(flat, -width / 2 - 0.05)];
        return [...left, ...right.toReversed()].flatMap(([x, , z]) => [x, z]);
    }),
    [...MARKET.map(([inner]) => inner), ...MARKET.map(([, outer]) => outer).toReversed()].flat(),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.2)),
    circle(...STALL, 0.35),
];
