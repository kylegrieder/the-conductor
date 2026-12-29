import type { Flat, ResortMap } from '../map/types';
import { circle } from '../scene/outline';

const box = (x0: number, x1: number, z0: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];

export const PLAZA_SHOPS = {
    west: [-6.6, -3.1, 11.2, 14.3],
    east: [3.3, 6.2, 10.7, 14.4],
} as const;
export const THEATER = { x: -21.6, z: 30.5, wide: 3.6, deep: 2.9 } as const;

export const RANCH = { x: -12.4, z: -53.4 } as const;

// What the models of this year stand on, so that guests and trees keep off it.
const FOOTPRINTS: readonly Flat[] = [
    // The mosaic pictures and the halls behind them
    box(2.95, 8.6, 7.1, 9.2),
    box(-8.6, -2.95, 7.1, 9.2),
    box(...PLAZA_SHOPS.west),
    box(...PLAZA_SHOPS.east),
    // The streamliner
    box(-3.05, -2.6, 11, 14.8),
    // The sun and its fountain
    circle(0.2, 18.6, 1.82),
    // The towers of the bridge
    ...[-2.5, 2.5].flatMap((x) => [9.38, 10.06].map((z) => circle(x, z, 0.14))),
    // The farm's barn, silo, stand and crops
    box(4.1, 6.5, 20.7, 22),
    box(8.3, 10.1, 20.9, 21.9),
    box(5.7, 11.1, 24.1, 25.5),
    // The ranch's barn, cabin and pen
    box(RANCH.x - 2.7, RANCH.x + 2.7, RANCH.z - 0.85, RANCH.z + 0.85),
    // The insects' theatre
    circle(15.4, 22.2, 2.35),
    box(
        THEATER.x - THEATER.wide / 2,
        THEATER.x + THEATER.wide / 2,
        THEATER.z - THEATER.deep / 2,
        THEATER.z + THEATER.deep / 2,
    ),
];
export const SOLID: ResortMap['buildings'] = FOOTPRINTS.map((outline) => ({
    height: 0.6,
    outline,
    style: 'drawn',
}));
