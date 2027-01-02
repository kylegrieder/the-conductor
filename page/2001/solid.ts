import type { Flat, ResortMap } from '../map/types';
import { circle } from '../scene/outline';

const box = (x0: number, x1: number, z0: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];

export const PLAZA_SHOPS = {
    west: [-5.75, -3.25, 11.2, 14.3],
    east: [3.3, 4.85, 10.7, 14.4],
} as const;
export const THEATER = { x: -21.6, z: 30.5, wide: 3.6, deep: 2.9 } as const;

export const LETTERS = { z: 4.62, at: (i: number) => (4.5 - i) * 0.52 + 0.35 } as const;
export const GATES = [-2.1, -1.05, 0, 1.05, 2.1] as const;
export const DINOSAUR = { x: -34.6, z: 33.4 } as const;
// Three towers that shot guests up towards the sky, where OpenHistoricalMap has them.
export const MALIBOOMER = { x: -35.66, z: 43.2, height: 5.5, turn: 0.5 } as const;
// The hall that Monsters, Inc. has today, and the front that the limousines left from.
export const LIMO = { west: 14.72, front: 9.24, wide: 4.2 } as const;
// Burger Invasion stood before the kitchen of today's Paradise Garden Grill.
export const BURGER = { x: -39.85, z: 31.9, turn: Math.PI / 2, radius: 0.72 } as const;
export const TOWER = { x: -3.3, z: 15.1, half: 0.27 } as const;
export const MIRRORS = [
    [-2.5, 16.5],
    [2.8, 16.6],
    [3.3, 18.3],
    [-3.3, 18.2],
    [2.7, 20],
    [-2.6, 20.1],
] as const;
// How far each side's mountains run from the gates, where Soarin's hangar cuts the west one short.
export const MURALS = { west: 2.3, east: 5.65 } as const;
// How far south of the theatres behind them the barn and the fruit stand are.
export const FARM_SHIFT = { barn: 0.3, stand: 1.05 } as const;
export const ROAD_MAP = { x: -36.25, z: 32.35, turn: 0.06 } as const;
export const BILLBOARD = { x: -34.85, z: 32.6, turn: 0.75 } as const;
export const MARQUEE = { x: -34.75, z: 42.1, turn: 2.36 } as const;
// The cinema at the west end of Downtown Disney, and the ground that later came free again.
export const CINEMA = { x: [-60.9, -51.8], z: [3.75, 11.9], foyer: 5.1 } as const;
export const CINEMA_GROUND: Flat = [
    -61.3, 2.05, -51.4, 2.05, -51.4, 5.3, -50.3, 5.3, -50.3, 12.4, -61.3, 12.4,
];
// Bare paving then: behind the round shop, beside the music club and before the station.
export const OPEN_GROUND: readonly Flat[] = [
    [-50.4, 5, -48.4, 5, -48.4, 12.4, -50.4, 12.4],
    [-41.4, -6.7, -40.45, -6.7, -40.45, -4.2, -41, -4.2],
    [-52, -0.5, -50.9, -0.5, -50.9, 0.3, -52, 0.3],
];
// The hall of ESPN Zone, whose silver corner is wider than the hall itself.
export const SPORTS = { west: -63.05, east: -58.3, north: -3.75, south: 0.35 } as const;
export const JUNGLE_POOL = { x: [-56.15, -55.66], z: [-6.3, -3] } as const;
export const SILO = { x: 6.2, z: 21.4 } as const;
export const TRACTORS = [
    [7.15, 21.6, 0.5, 1],
    [7.6, 23, 1.3, 0.72],
] as const;
export const COWS = [
    [1.1, 26.7, 0.7, '#2b2724'],
    [1.55, 26.5, 1.3, '#8a3a24'],
] as const;
export const GROVE = [2.2, 2.75, 3.3, 3.85, 4.4].flatMap((x) =>
    [25.1, 25.65, 26.2].map((z) => [x, z] as const),
);
export const FARM_SIGN = { x: 3.1, z: 23.2 } as const;
export const ROTUNDA = { x: -19.1, z: 31.9 } as const;
export const RANCH = { x: -12.4, z: -53.4 } as const;

// What the models of this year stand on, so that guests and trees keep off it.
const FOOTPRINTS: readonly Flat[] = [
    box(CINEMA.x[0] + 0.5, CINEMA.x[1], CINEMA.z[0], CINEMA.foyer),
    box(...CINEMA.x, CINEMA.foyer, CINEMA.z[1]),
    box(...JUNGLE_POOL.x, ...JUNGLE_POOL.z),
    [
        ...[SPORTS.east, SPORTS.south, SPORTS.east + 0.56, SPORTS.south - 0.28],
        ...[SPORTS.east, SPORTS.south - 0.5],
    ],
    [
        ...[SPORTS.east, SPORTS.south, SPORTS.east - 0.28, SPORTS.south + 0.56],
        ...[SPORTS.east - 0.5, SPORTS.south],
    ],
    // The mosaic pictures and the halls behind them
    box(2.95, 8.6, 7.1, 9.2),
    box(-2.95 - MURALS.west, -2.95, 7.1, 8.9),
    box(...PLAZA_SHOPS.west),
    box(...PLAZA_SHOPS.east),
    // The letters before the gates, and the gates
    ...Array.from({ length: 10 }, (_, i) => circle(LETTERS.at(i), LETTERS.z, 0.2)),
    ...GATES.map((x) => box(x - 0.09, x + 0.09, 6.8, 7.5)),
    // The streamliner
    box(-3.05, -2.6, 11, 14.8),
    // The sun and its fountain
    circle(0.2, 18.6, 1.82),
    box(TOWER.x - TOWER.half, TOWER.x + TOWER.half, TOWER.z - TOWER.half, TOWER.z + TOWER.half),
    ...MIRRORS.map(([x, z]) => circle(x, z, 0.06)),
    box(LIMO.west, LIMO.west + LIMO.wide, LIMO.front - 0.2, LIMO.front + 0.2),
    circle(BURGER.x, BURGER.z, BURGER.radius * 1.07),
    circle(ROTUNDA.x, ROTUNDA.z, 0.72),
    // The towers of the bridge
    ...[-2.5, 2.5].flatMap((x) => [9.38, 10.06].map((z) => circle(x, z, 0.14))),
    // The farm's barn, silo, stand and crops
    box(4.1, 6.5, 20.7 + FARM_SHIFT.barn, 22 + FARM_SHIFT.barn),
    box(8.3, 10.1, 20.9 + FARM_SHIFT.stand, 22 + FARM_SHIFT.stand),
    box(5.45, 11.35, 23.9, 25.7),
    ...TRACTORS.map(([x, z]) => circle(x, z, 0.36)),
    ...COWS.map(([x, z]) => circle(x, z, 0.2)),
    ...GROVE.map(([x, z]) => circle(x, z, 0.22)),
    box(FARM_SIGN.x - 0.4, FARM_SIGN.x + 0.4, FARM_SIGN.z - 0.12, FARM_SIGN.z + 0.12),
    box(11.7, 12.35, 23.5, 25.25),
    // The dinosaur and the towers
    circle(DINOSAUR.x, DINOSAUR.z, 0.6),
    circle(MALIBOOMER.x, MALIBOOMER.z, 1.15),
    box(ROAD_MAP.x - 1.12, ROAD_MAP.x + 1.12, ROAD_MAP.z - 0.12, ROAD_MAP.z + 0.12),
    circle(BILLBOARD.x, BILLBOARD.z, 0.42),
    ...[-1, 1].map((side) =>
        circle(
            MARQUEE.x + side * 0.5 * Math.cos(MARQUEE.turn),
            MARQUEE.z - side * 0.5 * Math.sin(MARQUEE.turn),
            0.06,
        ),
    ),
    // The ranch's barn and cabin
    box(RANCH.x - 0.9, RANCH.x + 2.7, RANCH.z - 0.85, RANCH.z + 0.85),
    // The insects' theatre
    circle(15.4, 24.25, 2.35),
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
