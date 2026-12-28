import type { Flat } from '../map/types';
import { WATER } from './boat-course';
import { GRANITE } from './grizzly-peak';
import type { Pieces, Put } from './pieces';
import { addStrip } from './raised-deck';
import type { RockPaint } from './rock-shapes';
import { addRockTunnel, stretch } from './river-tunnel';
import { band } from './shapes';
import { mitred, spaced, type Line, type Point } from './timber';

export const CANYON: RockPaint = {
    side: '#b98a60',
    ledge: '#cfa67c',
    shade: '#8a6242',
    streaks: ['#b98a60', '#c69a70', '#a87c56', '#b5a690'],
};

const [RAPIDS, FOAM] = ['#5fa8a8', '#dcece8'];

// The conveyor that lifts the rafts up to the mountain, on timber bents.
export const LIFT: Line = [
    // Its foot is under the river's water, where the rafts float on to it
    [-19.28, 0.02, 24.46],
    [-17.26, 0.3, 24.62],
    [-10.35, 1.42, 25.03],
    // Over its crest, where it tips the rafts into the river
    [-9.98, 1.36, 25.05],
];

// The trough that carries the river over Washout Falls, between two rocks.
export const AQUEDUCT: Line = [
    [-12.62, 0.62, 16.95],
    [-12.8, 0.66, 16.25],
    [-12.78, 0.66, 15.71],
    [-12.5, 0.7, 15.1],
];

// The river from the top of the lift, once round the mountain's shoulder and over Bear Claw Falls.
export const HIGH_RIVER: Line = [
    [-10.02, 1.35, 25.05],
    [-9.74, 1.27, 25.04],
    [-9.39, 1.24, 25],
    [-8.69, 1.23, 24.7],
    [-8.54, 1.22, 23.98],
    [-8.79, 1.21, 23.36],
    [-8.97, 1.2, 22.8],
    [-8.96, 1.19, 22.37],
    [-8.81, 1.18, 21.34],
    [-8.39, 1.17, 20.39],
    [-8.31, 1.16, 19.83],
    [-8.34, 1.16, 19.48],
    [-8.7, 1.15, 19.09],
    [-8.95, 1.15, 18.66],
    [-8.97, 1.14, 18.27],
    [-8.64, 1.13, 17.66],
    [-8.19, 1.13, 17.44],
    [-7.81, 1.12, 17.39],
    [-7.42, 1.12, 17.55],
    [-7.13, 1.11, 17.85],
    [-6.9, 1.1, 18.33],
    [-6.89, 1.1, 18.55],
    [-6.92, 1.08, 19.2],
    [-7.03, 0.8, 19.83],
    [-7.17, 0.76, 20.44],
];
// Its lower half, from the mountain's foot to the aqueduct.
export const LOW_RIVER: Line = [
    [-7.17, 0.76, 20.44],
    [-7.3, 0.75, 21.18],
    [-7.22, 0.75, 22.39],
    [-7.61, 0.75, 22.95],
    [-8.15, 0.74, 23.01],
    [-9.18, 0.74, 22.89],
    [-10.18, 0.73, 22.4],
    [-10.53, 0.73, 22.23],
    [-10.83, 0.73, 21.76],
    [-10.87, 0.72, 20.39],
    [-10.85, 0.72, 19.41],
    [-11.12, 0.72, 18.99],
    [-11.62, 0.71, 18.8],
    [-12.16, 0.71, 18.6],
    [-12.42, 0.71, 18.06],
    [-12.53, 0.7, 17.3],
    [-12.62, 0.695, 16.95],
];
// Round again beyond the aqueduct, and down Frog Jump Falls to pass beneath it.
export const FROG_JUMP: Line = [
    [-12.46, 0.72, 15.12],
    [-12.3, 0.72, 15],
    [-12.05, 0.71, 14.97],
    [-11.46, 0.7, 15.21],
    [-11.05, 0.69, 15.57],
    [-10.9, 0.68, 16.05],
    [-10.95, 0.68, 16.42],
    [-11.31, 0.67, 16.68],
    [-11.67, 0.64, 16.56],
    [-12.19, 0.24, 16.15],
    [-12.5, 0.07, 15.87],
    [-12.7, WATER, 15.7],
];

const HALF = 0.19;
const worn = (i: number) => 0.8 + 0.4 * Math.abs(Math.sin(i * 12.9 + 4.1));

// A river between walls of rock that spread down to the ground.
function addRun(put: Put, line: Line): void {
    const fine = spaced(line, 0.46);
    addStrip(put, RAPIDS, fine, HALF * 2);
    for (const side of [1, -1]) {
        const ring = (out: (high: number, i: number) => number, up: (y: number) => number) => {
            const far = fine.map(([, y], i) => out(y - WATER, i));
            const edges = far.map((offset) => mitred(fine, side * offset));
            return edges.flatMap((edge, i): Point[] => {
                const at = edge[i];
                return at ? [[at[0], up(at[1]), at[2]]] : [];
            });
        };
        const rows = [
            ring(
                () => HALF,
                (y) => y - 0.02,
            ),
            ring(
                () => HALF + 0.02,
                (y) => y + 0.05,
            ),
            ring(
                (_, i) => HALF + 0.09 * worn(i),
                (y) => y + 0.03,
            ),
            ring(
                (high, i) => HALF + 0.08 + 0.2 * high * worn(i + 7),
                (y) => y * 0.5,
            ),
            ring(
                (high, i) => HALF + 0.05 + 0.38 * high * worn(i + 3),
                () => 0,
            ),
        ];
        rows.slice(1).forEach((outer, row) => {
            const inner = rows[row] ?? outer;
            const colour = [CANYON.shade, CANYON.ledge, CANYON.side, '#a87c56'][row] ?? CANYON.side;
            put(side > 0 ? band(outer, inner) : band(inner, outer), colour, [0, 0, 0]);
        });
    }
}

// White water down the middle of the two falls, and the rocks round their feet.
function addFoam(put: Put): void {
    const lift = (line: Line): Line => line.map(([x, y, z]) => [x, y + 0.006, z]);
    addStrip(put, FOAM, lift(HIGH_RIVER.slice(-3)), 0.26);
    addStrip(put, FOAM, lift(FROG_JUMP.slice(8, 11)), 0.26);
}

// Where the river runs through the bear's mountain, high up and lower down, and under itself.
export const TUNNELS = [
    { line: stretch(HIGH_RIVER, 3.25, 6.5), paint: GRANITE, swell: 0.3 },
    {
        line: stretch([...HIGH_RIVER, ...LOW_RIVER.slice(1)], 12.8, 15.3),
        paint: GRANITE,
        swell: 0.2,
    },
    { line: stretch(LOW_RIVER, 2.72, 5.4), paint: CANYON, below: 1.12 },
] as const;

export function addRapids(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    [HIGH_RIVER, LOW_RIVER, FROG_JUMP].forEach((line) => addRun(put, line));
    addFoam(put);
    for (const tunnel of TUNNELS) addRockTunnel(put, tunnel);
}

export const rapidsRoofs = (): readonly Flat[] =>
    [HIGH_RIVER, LOW_RIVER, FROG_JUMP].map((line) => {
        const [left, right] = [mitred(line, 0.5), mitred(line, -0.5)];
        return [...left, ...right.toReversed()].flatMap(([x, , z]) => [x, z]);
    });
