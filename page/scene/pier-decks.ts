import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { type Pieces, type Put } from './pieces';
import { addBillboards } from './pier-billboards';
import {
    addDeck,
    addPiles,
    addStrip,
    broken,
    deckLine,
    evenly,
    pairsAcross,
    straightened,
} from './raised-deck';
import { addSail, sailPosts, sailRoof, type Sail } from './sails';
import { band, prism, slopes } from './shapes';
import { addBents, addFence, addPlanks, mitred, raise, spaced, strip, type Line } from './timber';
import { addUmbrella } from './umbrellas';
import { BOARDWALK, PIER_BRIDGE, STATION_BRIDGE } from './waterfront-ways';

const IRON = '#2a2622';
const PAVING = '#8e7e7c';
const PLANK = '#a8906c';
const TIMBER = '#4a3527';
const LAMP = '#e8b428';

// Where the deck of the bridge and the curved boardwalk run into one another, and where the
// boardwalk's queue path leaves it.
const CORNER = [
    [-16.87, 43.35, 0.66],
    [-16.5, 43.62, 0.42],
    [-15.42, 48.42, 0.26],
] as const;

// Whether a place is on the side of the boardwalk's middle where the bay is.
const isInside = (x: number, z: number) => Math.hypot(x + 15.9, (z - 45.85) * 1.15) < 2.2;

const RAILS = { colour: IRON, height: 0.13, bars: 2, gap: 0.24, thick: 0.01 } as const;
// South of here a rail runs along the outside of the boardwalk, and north of it a tall fence.
const RAILED_FROM = 47.12;
const isRailed = (x: number, z: number) => z > RAILED_FROM && x < -13;
// The cream umbrellas by the ice cream stand.
const UMBRELLAS = [
    [-14.3, 43.62],
    [-13.57, 44.09],
    [-13.26, 44.48],
    [-13.1, 44.75],
] as const;

// The outer edge of the boardwalk from the ice cream stand to where its rail begins.
const fenceLine = (outer: Line): Line => [
    [-13.58, BOARDWALK.rise, 43.9],
    ...straightened(
        spaced(outer, 0.05).filter(([x, , z]) => !isRailed(x, z) && (x > -13.42 || z > 45)),
    ).toReversed(),
];

function addLamp(put: Put, x: number, y: number, z: number): void {
    put(new CylinderGeometry(0.012, 0.018, 0.46, 5, 1, true), LAMP, [x, y + 0.23, z]);
    put(new BoxGeometry(0.16, 0.014, 0.014), LAMP, [x, y + 0.43, z]);
    for (const side of [-0.075, 0.075]) {
        const globe = new SphereGeometry(0.03, 6, 4);
        put(globe, '#f6f2e6', [x + side, y + 0.47, z], undefined, WALL.neon);
    }
}

// Darker bands across the paving, which fan out round the bend.
function addJoints(put: Put, line: Line): void {
    const fine = raise(spaced(line, 0.07), 0.0055);
    const [near, far] = [1, -1].map((side) => mitred(fine, side * (BOARDWALK.width / 2 - 0.15)));
    for (let i = 4; i < fine.length - 4; i += 7) {
        const [a, b, c, d] = [near?.[i], near?.[i + 1], far?.[i], far?.[i + 1]];
        if (a && b && c && d) put(band([a, b], [c, d]), '#7b6c6c', [0, 0, 0]);
    }
}

function addBoardwalk(pieces: Pieces, put: Put): void {
    addDeck(put, BOARDWALK, {
        deck: PAVING,
        lift: 0.004,
        side: '#5d4a3a',
    });
    const line = deckLine(BOARDWALK);
    const outer = mitred(line, -BOARDWALK.width / 2);
    const railed = spaced(outer, 0.12).filter(([x, , z]) => isRailed(x, z));
    for (const edge of [mitred(line, BOARDWALK.width / 2), railed])
        broken(edge, CORNER).forEach((stretch) => addFence(put, stretch, RAILS));
    addBillboards(pieces, fenceLine(outer), -1);
    addJoints(put, line);
    // Strips of plank along both edges of the paving
    for (const side of [1, -1]) {
        const strip = raise(mitred(line, side * (BOARDWALK.width / 2 - 0.09)), 0.006);
        addStrip(put, PLANK, strip, 0.12);
    }
    // The launch runs under the deck between these two places
    const launch = (x: number, z: number) => Math.abs(z - (46.4 - (x + 12.8) * 0.1224)) > 0.24;
    addPiles(put, BOARDWALK, {
        colour: TIMBER,
        gap: 0.34,
        radius: 0.022,
        above: 0.17,
        cap: '#8b8f92',
        stands: (x, z) =>
            launch(x, z) &&
            (isInside(x, z) || isRailed(x, z)) &&
            !CORNER.some(([a, b, r]) => Math.hypot(x - a, z - b) < r),
    });
    addBents(put, raise(line, -0.035), {
        colour: TIMBER,
        width: BOARDWALK.width * 0.5,
        gap: 0.6,
        stands: (x, z) => launch(x, z) && launch(x + 0.2, z) && launch(x - 0.2, z),
    });
    const lamps = evenly(mitred(line, BOARDWALK.width / 2 + 0.05), 1.05);
    for (const [x, y, z] of lamps) if (launch(x, z)) addLamp(put, x, y, z);
    const raised = pieces.group(0, 0, 1, { base: BOARDWALK.rise });
    for (const [x, z] of UMBRELLAS) addUmbrella(raised, x, z, '#efe3c0', 0.15, 0.29);
}

const PIERS = [0.22, 0.32, 0.42];

function addPierBridge(put: Put): void {
    addDeck(put, PIER_BRIDGE, {
        deck: '#978c86',
        side: '#bdb4a4',
        thick: 0.06,
        fence: { colour: '#232326', height: 0.14, bars: 3, gap: 0.2, thick: 0.01 },
        open: CORNER,
    });
    for (const [x, z] of pairsAcross(PIER_BRIDGE, PIERS, -0.12)) {
        put(new BoxGeometry(0.16, 0.25, 0.2), '#bdb4a4', [x, 0.125, z]);
    }
    for (const [x, z] of pairsAcross(PIER_BRIDGE, [0.2, 0.36, 0.5], 0.03)) {
        put(new CylinderGeometry(0.012, 0.02, 0.52, 5, 1, true), '#24382e', [x, 0.56, z]);
        put(new CylinderGeometry(0.04, 0.025, 0.08, 6), '#f4e6b8', [x, 0.85, z]);
        put(new ConeGeometry(0.05, 0.05, 6), '#24382e', [x, 0.91, z]);
    }
}

// The rail and piles along the water's edge, on both sides of where the launch crosses it.
const SHORE: readonly Line[] = [
    [
        [-18, 0, 47.56],
        [-20, 0, 47.68],
        [-22.4, 0, 47.86],
    ],
    [
        [-26.4, 0, 47.68],
        [-27.8, 0, 47.18],
        [-29.9, 0, 46],
    ],
];

function addShore(put: Put): void {
    for (const line of SHORE) {
        addFence(put, line, { colour: IRON, height: 0.13, bars: 2, gap: 0.3, thick: 0.01 });
        for (const [x, , z] of evenly(line, 0.34)) {
            put(new CylinderGeometry(0.022, 0.022, 0.17, 5), TIMBER, [x, 0.085, z - 0.04]);
        }
    }
}

// Fills the corner between the ends of the bridge and the boardwalk, and rails it off.
function addCorner(put: Put): void {
    const fence = { colour: IRON, height: 0.13, bars: 2, gap: 0.24, thick: 0.01 };
    const corner = [
        [-17.3, 43.34],
        [-16.85, 43.34],
        [-17.12, 43.86],
    ] as const;
    put(prism(corner, [0.24, 0.302]), PAVING, [0, 0, 0]);
    const west: Line = [
        [-17.29, 0.3, 42.7],
        [-17.29, 0.3, 43.35],
        [-17.11, 0.3, 43.84],
        [-16.42, 0.3, 44.2],
    ];
    const east: Line = [
        [-16.45, 0.3, 42.84],
        [-16.44, 0.3, 42.86],
        [-16.06, 0.3, 42.87],
    ];
    for (const line of [west, east]) addFence(put, line, fence);
}

function addStationBridge(put: Put): void {
    addDeck(put, STATION_BRIDGE, {
        deck: '#8e9498',
        side: '#5a5e66',
        fence: { colour: '#5a5e66', height: 0.13, bars: 2, gap: 0.2, thick: 0.009 },
        open: [[-13.6, 51.5, 0.24]],
    });
    for (const [x, z] of pairsAcross(STATION_BRIDGE, [0.24, 0.76], -0.02)) {
        put(new BoxGeometry(0.03, 0.31, 0.03), '#5a5e66', [x, 0.155, z]);
    }
}

// The way that staff use at the west end of the coaster.
const WEST_BRIDGE: Line = [
    [-35.5, 0.3, 40.42],
    [-34.6, 0.34, 40.92],
    [-33.35, 0.3, 41.66],
];

// Six kiosks shaped like lanterns, which stand on floats in the bay.
export const LANTERNS = [
    [-31.45, 40.45],
    [-30.4, 41.9],
    [-28.9, 43.35],
    [-27.7, 44.7],
    [-26.1, 45.95],
    [-24.4, 46.45],
] as const;

function addLantern(pieces: Pieces, [x, z]: (typeof LANTERNS)[number]): void {
    const put = pieces.group(x, z, 1, { turn: -0.7 });
    put(new BoxGeometry(0.44, 0.07, 0.44), '#6a6660', [0, 0.035, 0]);
    put(slopes(0.36, 0.4, 0.36, 0.72), '#f2efe6', [0, 0.27, 0]);
    put(new BoxGeometry(0.36, 0.03, 0.36), '#d9b45a', [0, 0.48, 0]);
    put(new ConeGeometry(0.27, 0.38, 4), '#3e9a9e', [0, 0.68, 0], (roof) => {
        roof.rotation.y = Math.PI / 4;
    });
    put(new ConeGeometry(0.19, 0.3, 4), '#2f7f86', [0, 0.76, 0]);
    put(new SphereGeometry(0.035, 6, 4), '#e0b040', [0, 0.92, 0]);
    put(
        new CylinderGeometry(0.1, 0.1, 0.3, 8, 1, false, 0, Math.PI).rotateX(-Math.PI / 2),
        '#2a5a8a',
        [0.36, 0.05, 0],
    );
}

// The platform where guests board the wheel, under cream sails.
const WHEEL_PLATFORM = { x: -29.35, z: 44.05, turn: -0.7 } as const;
const WHEEL_SAIL: Sail = {
    colour: '#ecd9a4',
    rim: [
        [-31.38, 0.4, 44.3],
        [-30.6, 0.46, 44.42],
        [-30.1, 0.85, 43.95],
        [-29.75, 0.55, 44.45],
        [-29.25, 0.44, 44.78],
        [-29.76, 0.42, 44.75],
        [-29.58, 0.38, 45.55],
        [-30.5, 0.38, 45.62],
        [-30.95, 0.42, 45.1],
        [-31.28, 0.4, 44.88],
    ],
    top: [-30.2, 0.7, 44.62],
    posts: [0, 6, 7, 9],
};

function addWheelPlatform(pieces: Pieces): void {
    const { x, z, turn } = WHEEL_PLATFORM;
    pieces.group(x, z, 1, { turn })(new BoxGeometry(1.5, 0.05, 0.42), '#c4beb2', [0, 0.06, 0]);
    addSail(pieces.group(0, 0), WHEEL_SAIL);
}

export function addPierDecks(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBoardwalk(pieces, put);
    addPierBridge(put);
    addCorner(put);
    addShore(put);
    addStationBridge(put);
    addPlanks(put, '#4a4a4c', WEST_BRIDGE, 0.24);
    for (const side of [0.11, -0.11]) {
        addFence(put, mitred(WEST_BRIDGE, side), { colour: IRON, gap: 0.3, thick: 0.01 });
    }
    addBents(put, raise(WEST_BRIDGE, -0.03), { colour: IRON, width: 0.18, gap: 0.8 });
    for (const lantern of LANTERNS) addLantern(pieces, lantern);
    addWheelPlatform(pieces);
}

// The piles of the boardwalk stand just outside its rail, where a long queue may pass.
const boardwalkPiles = (): readonly Flat[] =>
    [1, -1]
        .flatMap((side) =>
            spaced(mitred(deckLine(BOARDWALK), side * (BOARDWALK.width / 2 + 0.022)), 0.34),
        )
        .filter(([x, , z]) => isInside(x, z) || isRailed(x, z))
        .map(([x, , z]) => circle(x, z, 0.04));

export const pierDeckFootprints = (): readonly Flat[] => [
    // The end of the rail along the shore, beside the way to the wheel
    [-27.79, 47.16, -29.89, 45.98, -29.93, 46.03, -27.82, 47.21],
    ...boardwalkPiles(),
    // The pictures stand out from the fence
    strip(fenceLine(mitred(deckLine(BOARDWALK), -BOARDWALK.width / 2)), 0.07),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.07)),
    ...LANTERNS.map(([x, z]) => circle(x, z, 0.31)),
    placed(WHEEL_PLATFORM, [
        [-0.76, -0.22],
        [0.76, -0.22],
        [0.76, 0.22],
        [-0.76, 0.22],
    ]),
    ...sailPosts(WHEEL_SAIL),
    ...spaced(WEST_BRIDGE, 0.8).map(([x, , z]) => circle(x, z, 0.14)),
    ...pairsAcross(STATION_BRIDGE, [0.24, 0.76], -0.02).map(([x, z]) => circle(x, z, 0.03)),
];

export const pierDeckRoofs = (): readonly Flat[] => [sailRoof(WHEEL_SAIL)];
