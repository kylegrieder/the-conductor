import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { slopes } from './storefronts';
import { addPlanks, addTimber, beside, spaced, strip, type Line, type Point } from './timber';

const [WHITE, CREAM, SKY, MINT, MOSS] = ['#f3f1ea', '#e6dcc6', '#a9c9e6', '#86bd9b', '#5f9a7a'];
const [BROWN, DARK_TIMBER, BRICK, LEAF] = ['#7a5238', '#5a3d2b', '#b48c72', '#4d8640'];

interface Hut {
    readonly at: readonly [x: number, z: number];
    readonly size: readonly [wide: number, deep: number];
    readonly turn: number;
    readonly wall: string;
    readonly roof: string;
    // How high its walls and the roof on them are.
    readonly high?: readonly [walls: number, roof: number];
    // The trim round its eaves.
    readonly trim: string;
}
// The stalls of the garden beside the mall, the snack chalet, and the clothes shop's two halves.
const HUTS: readonly Hut[] = [
    { at: [10.97, -56], size: [0.4, 0.4], turn: 0.85, wall: CREAM, roof: WHITE, trim: SKY },
    { at: [10.92, -54.72], size: [0.4, 0.34], turn: 0.1, wall: CREAM, roof: WHITE, trim: SKY },
    {
        at: [8.52, -52.05],
        size: [0.4, 0.38],
        turn: -0.5,
        wall: CREAM,
        roof: WHITE,
        trim: '#d8b48a',
    },
    { at: [11.8, -51.84], size: [0.4, 0.34], turn: 1.2, wall: BROWN, roof: '#d2b8a2', trim: WHITE },
    {
        at: [10.2, -51.14],
        size: [0.66, 0.42],
        turn: 0,
        wall: CREAM,
        roof: BRICK,
        high: [0.3, 0.24],
        trim: BROWN,
    },
    { at: [10.02, -50.76], size: [0.46, 0.44], turn: 0.6, wall: CREAM, roof: BRICK, trim: BROWN },
];

interface Shelter {
    readonly line: readonly (readonly [x: number, z: number])[];
    readonly wide: number;
    readonly high: number;
    readonly colour: string;
}
// The long roof over the old motor boat landing, and the one left from the Viewliner's station.
const SHELTERS: readonly Shelter[] = [
    {
        line: [
            [11.85, -52.5],
            [12.55, -53.6],
            [13.25, -54.7],
        ],
        wide: 0.42,
        high: 0.44,
        colour: WHITE,
    },
    {
        line: [
            [12.16, -51.4],
            [12.65, -51.2],
            [13.25, -51.12],
        ],
        wide: 0.22,
        high: 0.4,
        colour: CREAM,
    },
];

// The green chalet of the Matterhorn's station: its two wings, then the gable between them.
const WINGS = [
    { at: [10.25, -48.03], long: 1.3, deep: 0.38, turn: 0.37, high: 0.42 },
    { at: [11.92, -48.08], long: 1.4, deep: 0.38, turn: -0.35, high: 0.42 },
    { at: [11.08, -48.35], long: 0.72, deep: 0.46, turn: Math.PI / 2, high: 0.5 },
    { at: [11.12, -49.58], long: 0.34, deep: 0.2, turn: Math.PI / 2, high: 0.36 },
] as const;
const PLATFORMS: readonly Line[] = [
    [
        [9.15, 0.05, -47.44],
        [10.2, 0.05, -47.82],
        [10.62, 0.05, -47.94],
    ],
    [
        [11.62, 0.05, -47.98],
        [12.1, 0.05, -47.89],
        [12.6, 0.05, -47.69],
        [13.55, 0.05, -47.33],
    ],
];

const UMBRELLAS = [
    [7.72, -57.3],
    [8.36, -57.42],
    [10.12, -56.42],
    [10.02, -55.2],
    [10.12, -54.05],
    [10.08, -51.75],
    [8.72, -55.2],
    [8.84, -53.75],
    [8.74, -52.66],
] as const;

// Raised planters, by their middle and size.
const BEDS = [
    [10.52, -55.82, 0.3, 0.42],
    [10.56, -55.25, 0.24, 0.3],
    [10.8, -53.95, 0.24, 0.4],
    [10.82, -53.35, 0.3, 0.22],
    [10.45, -52.42, 0.3, 0.22],
    [11.42, -56.36, 0.3, 0.2],
] as const;

function addHut(
    put: Put,
    { size: [wide, deep], wall, roof, trim, high = [0.27, 0.15] }: Hut,
): void {
    const [walls, top] = high;
    put(new BoxGeometry(wide * 0.82, walls, deep * 0.82), wall, [0, walls / 2, 0]);
    put(new BoxGeometry(wide * 0.6, walls * 0.4, deep * 0.84), '#4a4038', [0, walls * 0.62, 0]);
    put(new BoxGeometry(wide, 0.025, deep), trim, [0, walls, 0]);
    put(slopes(wide * 0.98, top, deep * 0.98, 0.2), roof, [0, walls + 0.012 + top / 2, 0]);
}

function addShelter(put: Put, { line, wide, high, colour }: Shelter): void {
    const top = line.map(([x, z]): Point => [x, high, z]);
    addPlanks(put, colour, top, wide, 0.035);
    addPlanks(put, colour, raised(top, 0.035), wide * 0.55, 0.035);
    for (const side of [-1, 1])
        for (const [x, , z] of spaced(beside(top, side * wide * 0.4), 0.55))
            put(new CylinderGeometry(0.014, 0.014, high, 5), '#cfc8ba', [x, high / 2 - 0.02, z]);
}
const raised = (line: Line, up: number): Line => line.map(([x, y, z]) => [x, y + up, z]);

// Where the posts of a wing stand, from its middle.
function wingPosts({ long, deep }: (typeof WINGS)[number]): readonly (readonly [number, number])[] {
    const posts = Math.max(2, Math.round(long / 0.32));
    return Array.from({ length: posts }, (_, i) => (i / (posts - 1) - 0.5) * (long - 0.1)).flatMap(
        (x) => [-1, 1].map((side) => [x, side * (deep / 2 - 0.05)] as const),
    );
}

function addStation(pieces: Pieces): void {
    for (const wing of WINGS) {
        const { at, long, deep, turn, high } = wing;
        const put = pieces.group(at[0], at[1], 1, { turn });
        put(slopes(long, 0.17, deep, 0.42), MINT, [0, high + 0.085, 0]);
        put(new BoxGeometry(long * 0.99, 0.02, deep * 0.99), MOSS, [0, high, 0]);
        for (const [x, z] of wingPosts(wing))
            put(new CylinderGeometry(0.014, 0.014, high, 5), DARK_TIMBER, [x, high / 2, z]);
    }
    const [x, z] = WINGS[2].at;
    const put = pieces.group(x, z);
    put(new BoxGeometry(0.12, 0.12, 0.12), CREAM, [0, 0.72, 0]);
    put(new ConeGeometry(0.12, 0.13, 4).rotateY(Math.PI / 4), MOSS, [0, 0.84, 0]);
    put(new CylinderGeometry(0.005, 0.005, 0.2, 4), WHITE, [0, 0.98, 0]);
    put(new BoxGeometry(0.09, 0.05, 0.004), '#c8202c', [0.047, 1.05, 0]);
}

function addPlatform(put: Put, line: Line): void {
    addPlanks(put, BROWN, line, 0.2, 0.05);
    const edge = spaced(beside(line, -0.09), 0.22);
    edge.forEach(([x, , z], i) => {
        put(new BoxGeometry(0.014, 0.11, 0.014), DARK_TIMBER, [x, 0.105, z]);
        const next = edge[i + 1];
        if (next) addTimber(put, DARK_TIMBER, [x, 0.15, z], [next[0], 0.15, next[2]], 0.012);
    });
}

export function addMallGardens(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const hut of HUTS) addHut(pieces.group(...hut.at, 1, { turn: hut.turn }), hut);
    SHELTERS.forEach((shelter) => addShelter(put, shelter));
    addStation(pieces);
    PLATFORMS.forEach((line) => addPlatform(put, line));
    for (const [x, z] of UMBRELLAS) {
        put(new CylinderGeometry(0.009, 0.009, 0.26, 5), WHITE, [x, 0.13, z]);
        put(new ConeGeometry(0.15, 0.08, 10), SKY, [x, 0.28, z]);
    }
    for (const [x, z, wide, deep] of BEDS) {
        put(new BoxGeometry(wide, 0.05, deep), CREAM, [x, 0.025, z]);
        put(new BoxGeometry(wide - 0.05, 0.03, deep - 0.05), LEAF, [x, 0.06, z]);
        for (const share of [-0.28, 0.02, 0.3]) {
            const bush = new SphereGeometry(0.06, 6, 4).scale(1, 0.7, 1);
            put(bush, LEAF, [x + share * wide, 0.08, z + share * deep * 0.5]);
        }
    }
}

function box([x, z]: readonly [number, number], wide: number, deep: number, turn: number): Flat {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ].flatMap(([i = 0, j = 0]) => {
        const [a, b] = [(i * wide) / 2, (j * deep) / 2];
        return [x + a * cos + b * sin, z - a * sin + b * cos];
    });
}

// Low enough for the trees in them, and those beside them, to spread over.
export const MALL_BEDS: readonly Flat[] = BEDS.map(([x, z, wide, deep]) =>
    box([x, z], wide, deep, 0),
);

// What nobody can walk through.
export const mallFootprints = (): readonly Flat[] => [
    ...HUTS.map(({ at, size, turn }) => box(at, size[0] * 0.82, size[1] * 0.82, turn)),
    ...MALL_BEDS,
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.04)),
    ...PLATFORMS.map((line) => strip(line, 0.07)),
    ...WINGS.flatMap((wing) => {
        const [cos, sin] = [Math.cos(wing.turn), Math.sin(wing.turn)];
        return wingPosts(wing).map(([x, z]) =>
            circle(wing.at[0] + x * cos + z * sin, wing.at[1] - x * sin + z * cos, 0.03),
        );
    }),
];

// The roofs that guests walk under but nothing grows through.
export const mallRoofs = (): readonly Flat[] => [
    ...WINGS.map(({ at, long, deep, turn }) => box(at, long, deep, turn)),
    ...HUTS.map(({ at, size, turn }) => box(at, size[0], size[1], turn)),
    ...SHELTERS.map(({ line, wide }) => {
        const flat = line.map(([x, z]): Point => [x, 0, z]);
        return strip(flat, wide / 2);
    }),
];
