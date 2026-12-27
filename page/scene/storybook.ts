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
import type { CarBox } from './road-cars';
import { addButte, addCaveMouth, type RockPaint } from './rock-shapes';
import { wedge } from './shapes';
import { sweep } from './sweep';

const [CREAM, STONE, BRASS, DARK] = ['#f1eadb', '#a79c90', '#c99a3a', '#3c4146'];

// A village in miniature on the two larger islands: x, z, how it is turned, its size and roof.
export const COTTAGES: readonly (readonly [
    x: number,
    z: number,
    turn: number,
    size: number,
    roof: string,
])[] = [
    [-3.35, -52.95, 0.4, 1, '#5d7f96'],
    [-2.95, -52.55, 1.2, 0.8, '#a9573f'],
    [-2.75, -53.25, -0.3, 1.1, '#7b8f55'],
    [-2.3, -52.85, 0.8, 0.8, '#5d7f96'],
    [-1.95, -53.25, 0.1, 0.7, '#a9573f'],
    [4.8, -51.2, -0.5, 0.9, '#7b8f55'],
    [5.25, -51.45, 0.6, 1.1, '#a9573f'],
    [5.35, -50.95, 1.3, 0.8, '#5d7f96'],
    [5.9, -51.75, -0.2, 1, '#7b8f55'],
];

const LINE_HEIGHT = 0.2;
const LINE_STOPS = [
    [-0.55, -55.35],
    [0.1, -55.62],
    [1.5, -55.68],
    [3, -55.6],
    [3.9, -55.62],
    [4.25, -55.2],
    [3.75, -54.93],
    [2.6, -54.72],
    [1.4, -54.6],
    [0.2, -54.55],
    [-0.5, -54.8],
] as const;

function littleLine(): Road {
    const curve = new CatmullRomCurve3(
        LINE_STOPS.map(([x, z]) => new Vector3(x, LINE_HEIGHT, z)),
        true,
        'centripetal',
    );
    curve.arcLengthDivisions = 600;
    return { curve, length: curve.getLength(), halfAt: () => 0.09 };
}
export const LITTLE_LINE = littleLine();
export const LITTLE_TRAIN = { cars: 5, length: 0.24, gap: 0.05, speed: 0.4 } as const;
const COACHES = ['#3d6f8e', '#d98a3a', '#5f9a68', '#b8505a', '#e3cf8e'] as const;

// The little train's boxes, which move with those of the cars.
export function littleTrainBoxes(): readonly CarBox[] {
    const { cars, length, gap, speed } = LITTLE_TRAIN;
    return Array.from({ length: cars }, (_, i) => i).flatMap((i) => {
        const place = {
            road: LITTLE_LINE,
            speed: speed / LITTLE_LINE.length,
            offset: (i * (length + gap)) / LITTLE_LINE.length,
        };
        const colour = COACHES[i] ?? COACHES[0];
        const body: CarBox = { ...place, seat: [0, 0.07, 0], size: [0.12, 0.07, length], colour };
        const top: CarBox = i
            ? { ...place, seat: [0, 0.165, 0], size: [0.13, 0.015, length * 0.9], colour: CREAM }
            : { ...place, seat: [0, 0.145, -0.07], size: [0.11, 0.09, 0.09], colour: DARK };
        const middle: CarBox = i
            ? { ...place, seat: [0, 0.13, 0], size: [0.09, 0.06, length * 0.7], colour: DARK }
            : { ...place, seat: [0, 0.15, 0.08], size: [0.035, 0.1, 0.035], colour: BRASS };
        return [body, middle, top];
    });
}

// A low stone viaduct with open arches between its piers.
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
    put(sweep(lowered(0.02), steps, 0.19, 0.04), STONE, [0, 0, 0]);
    put(sweep(lowered(-0.004), steps, 0.09, 0.016), DARK, [0, 0, 0]);
    for (const { at, side } of roadPoints(LITTLE_LINE, 0.42).slice(0, -1)) {
        const pier = new BoxGeometry(0.17, LINE_HEIGHT - 0.03, 0.1);
        put(pier, STONE, [at.x, (LINE_HEIGHT - 0.03) / 2, at.z], (piece) => {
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
    addButte(put, [-4.2, -52.25], [0.95, 0.8], [0, 0.66], SAND);
    addButte(put, [-4.32, -52.75], [0.9, 0.8], [0, 0.56], SAND);
    for (const [x, z, turn, paint] of [
        [4.1, -51.88, 3.0, TAN],
        [-3.97, -51.83, 0.75, SAND],
        [-4.24, -53.08, 2.6, SAND],
    ] as const) {
        addCaveMouth(pieces.group(x, z, 1, { turn }), [0.3, 0.27], paint);
    }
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
    addTunnels(pieces);
    addMonstro(pieces);
    addTentPeaks(put);
}

export function storybookFootprints(): readonly Flat[] {
    const line = roadPoints(LITTLE_LINE, 0.25).map(({ at }) => circle(at.x, at.z, 0.16));
    const homes = COTTAGES.map(([x, z, , size]) => circle(x, z, 0.14 * size));
    return [...line, ...homes, circle(BEACON.x, BEACON.z, BEACON.radius), MONSTRO_FOOTPRINT];
}
