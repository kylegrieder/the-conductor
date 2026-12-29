import { CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBulbRib, addBulbs } from './bulb-strings';
import type { Pieces, Put } from './pieces';
import { DECK, surveyed } from './pier-level';
import { addSail, sailPosts, sailRoof, type Sail } from './sails';
import { band, prism } from './shapes';
import { addFence, addTimber, type Line, type Point } from './timber';

const [STEEL, GLAZING] = ['#eef0ee', '#27425c'];
const STRIPES = ['#6f93bd', '#eef2f4'] as const;
const STRIPE_COUNT = 19;

// The open steel canopy over the way in, between Lamplight Lounge and Knick's Knacks.
const CANOPY = { west: -17.4, ridge: -16.85, east: -16.2, north: 41.52, south: 42.86 } as const;
const [EAVES, TOP] = [surveyed(9), surveyed(11.1)];
const FRAMES = [0, 1, 2, 3].map((i) => CANOPY.north + ((CANOPY.south - CANOPY.north) * i) / 3);

// How high the roof is at a place across the canopy.
const roofAt = (x: number): number => {
    const { west, ridge, east } = CANOPY;
    const share = x < ridge ? (x - west) / (ridge - west) : (east - x) / (east - ridge);
    return EAVES + (TOP - EAVES) * share;
};

function addRoof(put: Put): void {
    const { west, ridge, east, north, south } = CANOPY;
    const edge = (x: number, lift: number): Line => [
        [x, roofAt(x) + lift, north - 0.05],
        [x, roofAt(x) + lift, south + 0.05],
    ];
    const wide = (south - north + 0.1) / STRIPE_COUNT;
    for (let i = 0; i < STRIPE_COUNT; i++) {
        const from = north - 0.05 + i * wide;
        const across = (x: number): Line => [
            [x, roofAt(x) + 0.018, from],
            [x, roofAt(x) + 0.018, from + wide],
        ];
        for (const [low, high] of [
            [west, ridge],
            [ridge, east],
        ] as const)
            put(band(across(low), across(high)), STRIPES[i % 2 ? 1 : 0], [0, 0, 0]);
    }
    // The dark underside, which is what guests see from below
    put(band(edge(ridge, 0), edge(west, 0)), GLAZING, [0, 0, 0]);
    put(band(edge(east, 0), edge(ridge, 0)), GLAZING, [0, 0, 0]);
    for (const x of [west, ridge, east]) {
        const [from, to] = edge(x, 0.012);
        if (from && to) addTimber(put, STEEL, from, to, 0.028);
    }
}

// One frame of posts, a tie beam on an arch, and the fan of struts up to the rafters.
function addFrame(put: Put, z: number, ends: boolean): void {
    const { west, ridge, east } = CANOPY;
    const at = (x: number, y: number): Point => [x, y, z];
    for (const x of [west + 0.03, east - 0.03]) {
        addTimber(put, STEEL, at(x, DECK), at(x, EAVES), 0.032);
        const inward = x < ridge ? 1 : -1;
        const brace = new TorusGeometry(0.17, 0.009, 3, 6, Math.PI / 2);
        put(brace, STEEL, [x + inward * 0.17, EAVES - 0.18, z], (piece) => {
            piece.rotation.z = inward > 0 ? Math.PI / 2 : 0;
        });
    }
    addTimber(put, STEEL, at(west, EAVES), at(east, EAVES), 0.024);
    for (const x of [west, east]) addTimber(put, STEEL, at(x, EAVES), at(ridge, TOP), 0.024);
    if (!ends) return;
    for (const x of [-17.22, -17.03, ridge, -16.65, -16.43])
        addTimber(put, STEEL, at(ridge + (x - ridge) * 0.45, EAVES), at(x, roofAt(x)), 0.012);
}

// The great tent of red cloth over the tables beside it.
const TENT: Sail = {
    colour: '#c8303c',
    rim: [
        [-17.07, surveyed(7.9), 43.7],
        [-16.3, surveyed(7.6), 44.04],
        [-15.89, surveyed(7), 44.52],
        [-16.46, surveyed(7), 45.07],
        [-17.11, surveyed(7.2), 45.07],
        [-17.57, surveyed(7.4), 44.65],
        [-17.33, surveyed(7.7), 44.04],
    ],
    top: [-16.78, surveyed(9.4), 44.48],
    posts: [0, 2, 3, 4, 5],
};
const TERRACE = [
    [-17.45, 43.35],
    [-16.9, 43.35],
    [-15.75, 44.25],
    [-15.87, 44.55],
    [-16.46, 45.1],
    [-17.13, 45.1],
    [-17.6, 44.66],
] as const;
const PILES = [
    [-17.52, 44.66],
    [-17.1, 45.03],
    [-16.48, 45.03],
    [-15.95, 44.54],
    [-17.35, 44.1],
    [-16.78, 44.55],
] as const;
const TABLES = [
    [-17.3, 44.45],
    [-17.0, 44.86],
    [-16.86, 44.4],
    [-16.5, 44.72],
    [-16.3, 44.42],
] as const;

function addTerrace(put: Put): void {
    put(prism(TERRACE, [DECK - 0.05, DECK - 0.004]), '#94826c', [0, 0, 0]);
    for (const [x, z] of PILES) addTimber(put, '#4a3527', [x, 0, z], [x, DECK - 0.04, z], 0.04);
    const rail: Line = [
        [-17.46, DECK, 43.8],
        [-17.58, DECK, 44.66],
        [-17.12, DECK, 45.08],
        [-16.47, DECK, 45.08],
        [-15.89, DECK, 44.55],
    ];
    addFence(put, rail, { colour: STEEL, height: 0.12, bars: 2, gap: 0.16, thick: 0.009 });
    for (const [x, z] of TABLES) {
        put(new CylinderGeometry(0.055, 0.055, 0.012, 7), '#6e4a34', [x, DECK + 0.08, z]);
        put(new CylinderGeometry(0.01, 0.01, 0.08, 4, 1, true), '#2a2622', [x, DECK + 0.04, z]);
        for (const [dx, dz] of [
            [0.085, 0],
            [-0.045, 0.075],
            [-0.045, -0.075],
        ] as const)
            put(new CylinderGeometry(0.02, 0.02, 0.05, 5), '#2f94a6', [
                x + dx,
                DECK + 0.025,
                z + dz,
            ]);
    }
}

function addTent(put: Put): void {
    addSail(put, TENT);
    // The seams from the mast to every corner, and to the middle of every edge
    TENT.rim.forEach((corner, i) => {
        const next = TENT.rim[(i + 1) % TENT.rim.length] ?? corner;
        const middle: Point = [
            (corner[0] + next[0]) / 2,
            (corner[1] + next[1]) / 2,
            (corner[2] + next[2]) / 2,
        ];
        for (const end of [corner, middle]) {
            const [x, y, z] = TENT.top;
            addTimber(put, '#8e2230', [x, y + 0.003, z], [end[0], end[1] + 0.003, end[2]], 0.014);
        }
    });
    const [x, y, z] = TENT.top;
    addTimber(put, STEEL, [x, DECK, z], [x, y + 0.06, z], 0.022);
    addBulbs(put, [...TENT.rim, ...TENT.rim.slice(0, 1)]);
}

export function addPierCanopy(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addRoof(put);
    FRAMES.forEach((z, i) => addFrame(put, z, i === 0 || i === 3));
    const { west, ridge, east, north, south } = CANOPY;
    for (const z of [north - 0.02, south + 0.02])
        addBulbRib(put, [
            [west, EAVES + 0.03, z],
            [ridge, TOP + 0.03, z],
            [east, EAVES + 0.03, z],
        ]);
    addTerrace(put);
    addTent(put);
}

const { west: WEST, east: EAST, north: NORTH, south: SOUTH } = CANOPY;
export const canopyFootprints = (): readonly Flat[] => [
    ...FRAMES.flatMap((z) =>
        [WEST + 0.03, EAST - 0.03].map((x): Flat => {
            const [w, e, n, s] = [x - 0.03, x + 0.03, z - 0.03, z + 0.03];
            return [w, n, e, n, e, s, w, s];
        }),
    ),
    // The dining terrace, beyond the edge of the boardwalk
    [
        ...[-17.46, 43.75, -17, 43.95, -16.4, 44.24, -15.8, 44.5],
        ...[-16.46, 45.12, -17.13, 45.12, -17.62, 44.66],
    ],
    ...sailPosts(TENT),
];
export const canopyRoofs = (): readonly Flat[] => [
    sailRoof(TENT),
    [WEST, NORTH, EAST, NORTH, EAST, SOUTH, WEST, SOUTH],
];
