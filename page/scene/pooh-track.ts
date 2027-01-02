import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import type { Buoy } from './boat-course';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { prism, wedge } from './shapes';
import { addFence, addPlanks, addTimber, beside, strip, type Line } from './timber';
import { addUmbrella } from './umbrellas';

type Spot = readonly [x: number, z: number];

// The mapped rails, out of one barn, past the platform and into the other.
export const POOH_TRACK: readonly Spot[] = [
    [-39.57, -36.67],
    [-39.5, -36.51],
    [-39.39, -36.44],
    [-39.24, -36.44],
    [-39.08, -36.55],
    [-38.7, -36.77],
    [-38.31, -37],
    [-38.08, -37.12],
    [-37.78, -37.2],
    [-37.38, -37.31],
    [-37.14, -37.32],
    [-36.77, -37.32],
    [-36.59, -37.32],
    [-36.47, -37.33],
    [-36.38, -37.42],
    [-36.37, -37.56],
    [-36.42, -37.68],
    [-36.68, -38.14],
];
// Where the beehives stop for people to climb in, and the way round that nobody sees.
const LOADING = 6;
const INSIDE: readonly Spot[] = [
    [-36.95, -38.6],
    [-37.25, -39.15],
    [-37.6, -39.7],
    [-38.3, -40.1],
    [-39.2, -40.1],
    [-39.9, -39.6],
    [-40.12, -38.8],
    [-39.95, -37.95],
    [-39.72, -37.15],
];
const RAILS = 0.08;
export const HIVE_WAY: readonly Buoy[] = [
    ...POOH_TRACK.slice(LOADING),
    ...INSIDE,
    ...POOH_TRACK.slice(0, LOADING),
].map(([x, z]) => [x, z, RAILS]);

const [RED, TIMBER, SHINGLE, DARK] = ['#7c302c', '#aaa292', '#77624f', '#15110f'];
const [CONCRETE, CLAY] = ['#b7aa97', '#b0603c'];

interface Barn {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly wide: number;
    readonly long: number;
    readonly eaves: number;
    readonly ridge: number;
}
// Each faces out of the doorway that the rails pass through.
const BARNS: readonly Barn[] = [
    { x: -36.7, z: -38.13, turn: 0.51, wide: 0.62, long: 1.15, eaves: 0.36, ridge: 0.6 },
    { x: -39.62, z: -36.72, turn: 0.36, wide: 0.46, long: 1.85, eaves: 0.34, ridge: 0.48 },
];

function addBarn(put: Put, { wide, long, eaves, ridge }: Barn): void {
    const [half, rise, over] = [wide / 2, ridge - eaves, 0.07];
    put(new BoxGeometry(wide, eaves, long), RED, [0, eaves / 2, -long / 2], undefined, WALL.planks);
    put(wedge(wide * 1.24, rise * 1.24, long + over), SHINGLE, [
        0,
        eaves - 0.02,
        (over - long) / 2,
    ]);
    put(wedge(wide * 0.98, rise * 0.98, 0.02), RED, [0, eaves, over + 0.004]);
    const door = half * 0.7;
    put(new BoxGeometry(door * 2, eaves - 0.06, 0.02), DARK, [0, (eaves - 0.06) / 2, 0.004]);
    // Pale logs that frame the door and brace the gable
    const front = over + 0.022;
    for (const side of [-1, 1]) {
        for (const x of [side * door, side * half])
            put(new BoxGeometry(0.035, eaves, 0.035), TIMBER, [x, eaves / 2, 0.02]);
        addTimber(
            put,
            TIMBER,
            [side * half * 1.2, eaves - 0.01, front],
            [0, eaves + rise * 1.14, front],
            0.024,
        );
        addTimber(
            put,
            TIMBER,
            [0, eaves + 0.02, front],
            [side * half * 0.5, eaves + rise * 0.58, front],
            0.02,
        );
    }
    addTimber(put, TIMBER, [-half * 1.1, eaves, front], [half * 1.1, eaves, front], 0.034);
}

// A beehive on its side, with a coil for a nose and a hood for a back seat.
export function beehive(put: Put): void {
    const [honey, comb, hood] = ['#d6a040', '#c08a32', '#f0cb45'];
    put(new BoxGeometry(0.17, 0.045, 0.42), '#9c5638', [0, 0.03, 0]);
    put(new BoxGeometry(0.15, 0.03, 0.39), honey, [0, 0.066, 0]);
    for (const [radius, width, colour] of [
        [0.07, 0.145, honey],
        [0.05, 0.155, comb],
        [0.03, 0.165, honey],
    ] as const)
        put(
            new CylinderGeometry(radius, radius, width, 12).rotateZ(Math.PI / 2),
            colour,
            [0, 0.125, 0.14],
        );
    for (const z of [0.06, 0.005, -0.05, -0.105])
        for (const side of [-1, 1])
            put(new CylinderGeometry(0.027, 0.03, 0.085, 6), honey, [side * 0.06, 0.1, z]);
    for (const z of [0.03, -0.08]) put(new BoxGeometry(0.09, 0.05, 0.03), hood, [0, 0.1, z]);
    put(
        new SphereGeometry(0.088, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 1.25, 0.8),
        hood,
        [0, 0.1, -0.15],
    );
    put(new BoxGeometry(0.05, 0.012, 0.05), '#3f9a72', [0.045, 0.19, 0.15]);
}

const onGround = (spots: readonly Spot[], high: number): Line =>
    spots.map(([x, z]) => [x, high, z]);

function addRails(put: Put): void {
    const line = onGround(POOH_TRACK, 0.03);
    addPlanks(put, CONCRETE, line, 0.42, 0.03);
    for (const [x, , z] of line)
        put(new CylinderGeometry(0.21, 0.21, 0.028, 12), CONCRETE, [x, 0.0155, z]);
    addPlanks(put, '#2c2a28', onGround(POOH_TRACK, 0.038), 0.05, 0.02);
    for (const side of [-1, 1])
        addPlanks(put, '#d8b23c', beside(onGround(POOH_TRACK, 0.034), side * 0.125), 0.012, 0.014);
    // The forecourt between the last bend and the barn
    const yard = [
        [-36.42, -37.4],
        [-36.55, -38.05],
        [-36.95, -37.95],
        [-37.2, -37.5],
        [-37.15, -37.34],
    ] as const;
    put(prism(yard, [0.001, 0.026]), CONCRETE, [0, 0, 0]);
}

const PLATFORM_FENCE: readonly Spot[] = [
    [-39.2, -36.18],
    [-38.81, -36.35],
    [-38.52, -36.5],
    [-38.2, -36.69],
];
const QUEUE_FENCE: readonly Spot[] = [
    [-37.82, -37.0],
    [-37.53, -37.1],
    [-37.3, -37.15],
    [-36.94, -37.16],
    [-36.62, -37.16],
];
const SHADES: readonly Spot[] = [
    [-37.93, -36.95],
    [-36.52, -37.04],
];
const POTS: readonly Spot[] = [
    [-37.03, -37.72],
    [-36.92, -37.86],
    [-36.98, -37.56],
];

// The log gable that people walk under to join the line.
const GATE = { x: -37.87, z: -36.46, turn: -1.035 } as const;

function addGate(put: Put): void {
    for (const side of [-1, 1])
        put(new CylinderGeometry(0.02, 0.024, 0.34, 6), '#5d4938', [side * 0.19, 0.17, 0]);
    put(wedge(0.5, 0.15, 0.2), '#5a4636', [0, 0.33, 0]);
    put(new BoxGeometry(0.3, 0.055, 0.016), '#8fc0dc', [0, 0.35, 0.108]);
    for (const [x, colour] of [
        [-0.09, '#f08a2c'],
        [-0.03, '#eab23c'],
        [0.03, '#e79aa8'],
        [0.09, '#8793a8'],
    ] as const)
        put(new SphereGeometry(0.02, 6, 4), colour, [x, 0.39, 0.108]);
}

export function addPoohTrack(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const barn of BARNS) addBarn(pieces.group(barn.x, barn.z, 1, { turn: barn.turn }), barn);
    addRails(put);
    for (const fence of [PLATFORM_FENCE, QUEUE_FENCE])
        addFence(put, onGround(fence, 0), { colour: '#8b7f6c', height: 0.11, gap: 0.11 });
    for (const [x, z] of SHADES) addUmbrella(put, x, z, '#b0946a', 0.14, 0.33, false);
    for (const [x, z] of POTS) {
        put(new CylinderGeometry(0.045, 0.03, 0.06, 8), CLAY, [x, 0.05, z]);
        put(new IcosahedronGeometry(0.05, 0), '#5f8a3c', [x, 0.1, z]);
    }
    addGate(pieces.group(GATE.x, GATE.z, 1, { turn: GATE.turn }));
}

const barnCorners = ({ wide, long }: Barn, over = 0) => {
    const half = wide * 0.5 + over;
    return [
        [-half, -long],
        [half, -long],
        [half, 0.06 + over],
        [-half, 0.06 + over],
    ] as const;
};

export const poohFootprints = (): readonly Flat[] => [
    ...POOH_TRACK.slice(1).map((to, i) => strip(onGround([POOH_TRACK[i] ?? to, to], 0), 0.1)),
    ...BARNS.map((barn) => placed(barn, barnCorners(barn))),
    ...POTS.map(([x, z]) => circle(x, z, 0.05)),
];
export const poohRoofs = (): readonly Flat[] => [
    ...BARNS.map((barn) => placed(barn, barnCorners(barn, 0.1))),
    ...SHADES.map(([x, z]) => circle(x, z, 0.14)),
    circle(GATE.x, GATE.z, 0.2),
];
