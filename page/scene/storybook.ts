import {
    BoxGeometry,
    CatmullRomCurve3,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    Vector3,
} from 'three';

import type { Flat } from '../map/types';
import { addMonstro, MONSTRO_FOOTPRINT } from './monstro';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { roadPoints, type Road } from './racers-road';
import { shareNear } from './ride-hours';
import type { CarBox } from './road-cars';
import { addButte, addCaveMouth, type RockPaint } from './rock-shapes';
import { wedge } from './shapes';
import { sweep } from './sweep';
import type { Point } from './timber';

const [CREAM, STONE, BRASS, DARK] = ['#f1eadb', '#a79c90', '#c99a3a', '#3c4146'];

// A village in miniature on the two larger islands: x, z, how it is turned, its size and roof.
export const COTTAGES: readonly (readonly [
    x: number,
    z: number,
    turn: number,
    size: number,
    roof: string,
])[] = [
    [-3.4, -53, 0.4, 1, '#5d7f96'],
    [-3.05, -52.75, 1.2, 0.8, '#a9573f'],
    [-2.8, -53.2, -0.3, 1.1, '#7b8f55'],
    [-3.35, -53.3, 0.8, 0.8, '#5d7f96'],
    [4.75, -52.55, -0.5, 0.9, '#7b8f55'],
    [4.4, -53.3, 0.6, 1.1, '#a9573f'],
    [4.95, -53.8, 1.3, 0.8, '#5d7f96'],
    [4.65, -54.3, -0.2, 1, '#7b8f55'],
];

// Casey Jr.'s way round Storybook Land, on the map, with how high it runs: over the canal and its
// own tracks on bridges, and along the ground between them.
const LINE_STOPS: readonly Point[] = [
    [-4.69, 0.1, -52.03],
    [-4.16, 0.1, -51.53],
    [-3.63, 0.1, -51.29],
    [-2.95, 0.11, -51.27],
    [-2.37, 0.11, -51.4],
    [-1.72, 0.11, -51.77],
    [-1.25, 0.12, -52.06],
    [-0.75, 0.12, -52.39],
    [-0.26, 0.12, -52.65],
    [0.34, 0.12, -52.78],
    [1.03, 0.16, -52.78],
    [1.68, 0.27, -52.7],
    [2.25, 0.38, -52.42],
    [2.87, 0.51, -51.92],
    [3.42, 0.56, -51.53],
    [3.95, 0.56, -51.34],
    [4.53, 0.56, -51.25],
    [5.16, 0.52, -51.36],
    [5.71, 0.43, -51.71],
    [6.03, 0.38, -52.13],
    [6.2, 0.36, -52.68],
    [6.19, 0.35, -53.3],
    [6.11, 0.34, -53.75],
    [5.9, 0.32, -54.21],
    [5.65, 0.28, -54.59],
    [4.99, 0.18, -55.07],
    [4.24, 0.14, -55.29],
    [3.07, 0.14, -55.27],
    [2.09, 0.14, -55.25],
    [1.37, 0.14, -55.24],
    [0.46, 0.14, -55.23],
    [-1.22, 0.14, -55.23],
    [-2.12, 0.14, -55.23],
    [-3.13, 0.14, -55.1],
    [-3.75, 0.19, -54.9],
    [-4.45, 0.32, -54.63],
    [-4.75, 0.42, -54.23],
    [-4.87, 0.51, -53.65],
    [-4.83, 0.54, -53.19],
    [-4.48, 0.55, -52.73],
    [-3.78, 0.56, -52.38],
    [-3.21, 0.56, -52.33],
    [-2.52, 0.57, -52.68],
    [-2.17, 0.58, -53.25],
    [-2.09, 0.58, -53.68],
    [-1.95, 0.58, -54.14],
    [-1.58, 0.58, -54.63],
    [-1.05, 0.58, -54.83],
    [-0.6, 0.58, -54.83],
    [-0.17, 0.58, -54.76],
    [0.34, 0.58, -54.66],
    [0.95, 0.58, -54.72],
    [1.64, 0.58, -54.87],
    [2.21, 0.58, -54.86],
    [2.62, 0.58, -54.68],
    [3.02, 0.57, -54.24],
    [3.18, 0.56, -53.78],
    [3.17, 0.54, -53.08],
    [3.26, 0.56, -52.49],
    [3.62, 0.58, -51.99],
    [4.26, 0.58, -51.68],
    [4.74, 0.57, -51.61],
    [5.18, 0.52, -51.76],
    [5.62, 0.43, -52.15],
    [5.87, 0.4, -52.56],
    [5.92, 0.37, -53.12],
    [5.78, 0.34, -53.81],
    [5.53, 0.31, -54.2],
    [5.1, 0.23, -54.59],
    [4.66, 0.17, -54.81],
    [4.18, 0.14, -54.87],
    [3.46, 0.14, -54.68],
    [3.05, 0.14, -54.38],
    [2.63, 0.14, -54.18],
    [2.21, 0.14, -54.18],
    [-1.82, 0.13, -54.14],
    [-2.26, 0.12, -54.22],
    [-2.84, 0.12, -54.34],
    [-3.5, 0.12, -54.32],
    [-4.08, 0.12, -54.04],
    [-4.59, 0.12, -53.57],
    [-4.81, 0.11, -52.85],
];

function littleLine(): Road {
    const curve = new CatmullRomCurve3(
        LINE_STOPS.map((stop) => new Vector3(...stop)),
        true,
        'centripetal',
    );
    curve.arcLengthDivisions = 1600;
    return { curve, length: curve.getLength(), halfAt: () => 0.09 };
}
export const LITTLE_LINE = littleLine();
const STATION = [-0.92, -52.2] as const;
export const LITTLE_TRAIN = { cars: 7, length: 0.24, gap: 0.05, speed: 0.5 } as const;
const COACHES = [
    '#3d6f8e',
    '#d98a3a',
    '#5f9a68',
    '#b8505a',
    '#e3cf8e',
    '#7a5a9a',
    '#c8412f',
] as const;

// The boxes of the two little trains, which move with those of the cars.
export function littleTrainBoxes(): readonly CarBox[] {
    const { cars, length, gap, speed } = LITTLE_TRAIN;
    const middle = shareNear(LITTLE_LINE.curve, STATION);
    return [0, 0.5].flatMap((start) =>
        Array.from({ length: cars }, (_, i) => {
            const place = {
                road: LITTLE_LINE,
                speed: speed / LITTLE_LINE.length,
                offset: start + (i * (length + gap)) / LITTLE_LINE.length,
                ride: 'Casey Jr. Circus Train',
                // Only one of them fits at the station
                ...(start === 0 && {
                    rest: middle + (((cars - 1) / 2 - i) * (length + gap)) / LITTLE_LINE.length,
                }),
            };
            return i ? coachBoxes(place, COACHES[i] ?? COACHES[0]) : engineBoxes(place);
        }).flat(),
    );
}

type Place = Pick<CarBox, 'road' | 'ride' | 'rest' | 'speed' | 'offset'>;
const { length: LONG } = LITTLE_TRAIN;
const engineBoxes = (place: Place): readonly CarBox[] => [
    { ...place, seat: [0, 0.07, 0], size: [0.12, 0.07, LONG], colour: COACHES[0] },
    { ...place, seat: [0, 0.15, 0.08], size: [0.035, 0.1, 0.035], colour: BRASS },
    { ...place, seat: [0, 0.145, -0.07], size: [0.11, 0.09, 0.09], colour: DARK },
];
const coachBoxes = (place: Place, colour: string): readonly CarBox[] => [
    { ...place, seat: [0, 0.07, 0], size: [0.12, 0.07, LONG], colour },
    { ...place, seat: [0, 0.13, 0], size: [0.09, 0.06, LONG * 0.7], colour: DARK },
    { ...place, seat: [0, 0.165, 0], size: [0.13, 0.015, LONG * 0.9], colour: CREAM },
];

// Where the boats, or its own lower track, pass beneath it.
const OPEN = [
    [3.75, -51.4, 0.5],
    [4.05, -51.72, 0.4],
    [6.15, -52.95, 0.55],
    [5.9, -52.95, 0.5],
    [3.15, -53.6, 0.45],
    [2.9, -54.33, 0.3],
    [-2, -54.14, 0.3],
    [-2.15, -53.75, 0.4],
    [-4.78, -52.95, 0.35],
    [-4.2, -52.5, 0.4],
] as const;
const mayStand = ({ x, z }: Vector3) =>
    !OPEN.some(([ox, oz, reach]) => Math.hypot(x - ox, z - oz) < reach);

// A track on a low bank of stone, which becomes a viaduct where it climbs.
function addLine(put: Put): void {
    const steps = Math.ceil(LITTLE_LINE.length / 0.16);
    const lowered = (down: number) =>
        new CatmullRomCurve3(
            roadPoints(LITTLE_LINE, 0.16)
                .slice(0, -1)
                .map(({ at }) => new Vector3(at.x, at.y - down, at.z)),
            true,
            'centripetal',
        );
    put(sweep(lowered(0.02), steps, 0.17, 0.04), STONE, [0, 0, 0]);
    put(sweep(lowered(-0.004), steps, 0.09, 0.016), DARK, [0, 0, 0]);
    for (const { at, side } of roadPoints(LITTLE_LINE, 0.4).slice(0, -1)) {
        if (!mayStand(at)) continue;
        const tall = at.y - 0.03;
        put(new BoxGeometry(0.13, tall, 0.09), STONE, [at.x, tall / 2, at.z], (piece) => {
            piece.rotation.y = Math.atan2(-side.z, side.x);
        });
    }
}

function addCottage(put: Put, roof: string): void {
    put(new BoxGeometry(0.17, 0.12, 0.13), CREAM, [0, 0.06, 0]);
    put(wedge(0.21, 0.12, 0.17), roof, [0, 0.092, 0]);
    put(new BoxGeometry(0.03, 0.09, 0.03), STONE, [0.055, 0.19, 0]);
    put(new BoxGeometry(0.035, 0.07, 0.01), DARK, [0, 0.036, 0.066]);
}

const SAND: RockPaint = { side: '#c79a62', ledge: '#dbb57e', shade: '#8f6a40' };
const TAN: RockPaint = { side: '#a78d7c', ledge: '#bda795', shade: '#7b6457' };
// The rocks behind Monstro, which the canal boats leave by, and the tunnel in the far west.
function addTunnels(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addButte(put, [3.86, -51.18], [0.85, 0.6], [0, 0.44], TAN);
    addButte(put, [4.1, -51.46], [0.82, 0.74], [0, 0.52], TAN);
    addButte(put, [-4.12, -52.22], [0.76, 0.72], [0, 0.46], SAND);
    addButte(put, [-4.24, -52.78], [0.7, 0.72], [0, 0.42], SAND);
    for (const [x, z, turn, wide, paint] of [
        [4.1, -51.88, 3.0, 0.3, TAN],
        [-3.95, -51.86, 0.75, 0.26, SAND],
        [-4.24, -53.08, 2.6, 0.3, SAND],
    ] as const) {
        addCaveMouth(pieces.group(x, z, 1, { turn }), [wide, 0.27], paint);
    }
}

// The patchwork quilt, a hillside of square flower beds between the tracks.
const QUILT = [
    '#b8443a',
    '#e0b84a',
    '#7a9a3f',
    '#d8823a',
    '#8f5a9a',
    '#e8dcb0',
    '#4f7a3a',
] as const;
function addQuilt(put: Put): void {
    [-55.05, -54.5, -54.36].forEach((z, row) => {
        for (let i = 0; i < 17; i++) {
            const x = -1.45 + i * 0.235 + (row % 2) * 0.08;
            const high = 0.035 + ((i + row) % 3) * 0.008;
            const bed = new BoxGeometry(0.2, high, 0.11);
            put(bed, QUILT[(i * 3 + row * 2) % 7] ?? QUILT[0], [x, high / 2, z]);
        }
    });
}

// The booth beside the landing is a small banded beacon.
const BEACON = { x: 4.05, z: -49.98, radius: 0.13 } as const;
function addBeacon(put: Put): void {
    const bands = 5;
    for (let i = 0; i < bands; i++) {
        const wide = (level: number) => BEACON.radius * (1 - (level / bands) * 0.38);
        const band = new CylinderGeometry(wide(i + 1), wide(i), 0.11, 12);
        put(band, i % 2 ? CREAM : '#9c2434', [0, 0.055 + i * 0.11, 0]);
    }
    put(new CylinderGeometry(0.11, 0.11, 0.02, 12), DARK, [0, 0.56, 0]);
    put(new CylinderGeometry(0.055, 0.055, 0.09, 8), '#f3dd92', [0, 0.612, 0]);
    put(new ConeGeometry(0.08, 0.09, 8), DARK, [0, 0.7, 0]);
    put(new SphereGeometry(0.016, 6, 4), BRASS, [0, 0.752, 0]);
}

// Where masts push up the theatre's cloth, and how far each peak spreads.
export const TENT_PEAKS: readonly (readonly [x: number, z: number, spread: number])[] = [
    [-0.75, -60.95, 0.95],
    [0.95, -62, 0.7],
    [-0.1, -59.1, 0.6],
];
// The tent is mapped 12 m high, and drawn a quarter taller.
const CLOTH = 1.49;
function addTentPeaks(put: Put): void {
    for (const [x, z, spread] of TENT_PEAKS) {
        const rise = spread * 0.62;
        put(new ConeGeometry(spread, rise, 12, 1, true), '#f4f4f2', [x, CLOTH + rise / 2, z]);
        const mast = CLOTH + rise + 0.22;
        put(new CylinderGeometry(0.02, 0.03, mast, 6), '#d5d8d8', [x, mast / 2, z]);
    }
}

export function addStorybook(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addLine(put);
    for (const [x, z, turn, size, roof] of COTTAGES) {
        addCottage(pieces.group(x, z, size, { turn }), roof);
    }
    addBeacon(pieces.group(BEACON.x, BEACON.z));
    addQuilt(put);
    addTunnels(pieces);
    addMonstro(pieces);
    addTentPeaks(put);
}

export const UNDER = 0.4;
export function storybookFootprints(): readonly Flat[] {
    // Guests and plants may pass below its bridges
    const line = roadPoints(LITTLE_LINE, 0.25)
        .filter(({ at }) => at.y < UNDER)
        .map(({ at }) => circle(at.x, at.z, 0.16));
    const homes = COTTAGES.map(([x, z, , size]) => circle(x, z, 0.14 * size));
    return [...line, ...homes, circle(BEACON.x, BEACON.z, BEACON.radius), MONSTRO_FOOTPRINT];
}
