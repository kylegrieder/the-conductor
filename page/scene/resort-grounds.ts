import type { Flat, ResortMap } from '../map/types';
import { points } from './outline';

type Area = readonly [west: number, east: number, north: number, south: number];

// The hotels and the shops beside them lie outside the parks' map, among what surrounds the resort.
const HOTEL_GROUNDS: readonly Area[] = [
    [-85, -46, -16, 24.5],
    [-61.5, -46, 23, 42.5],
];
// Where guests get on the trams between the two parking structures.
const TRAM_STOP: Area = [-59, -50, -60, -41];

const inside = (x: number, z: number, [west, east, north, south]: Area): boolean =>
    x > west && x < east && z > north && z < south;

// Outside the parks but dark with them: the hotels and shops over Disneyland Drive, and the trams' road beside it.
const DARK_TOO: readonly Area[] = [
    // The hall, the towers and the rest of the hotel, but none of the parking to the north.
    [-86.5, -78.4, -11.8, 25],
    [-58, -48.6, -7.3, 25],
    [-86.5, -48.6, -2.7, 25],
    [-62, -48.6, 22, 43],
    [-47.2, -43, -57.5, -20],
];
// How far the town's light takes to fade out at its edges.
const FADE = 1.6;
// The town and its roads begin past these edges of the parks, and stay lit all night.
const PARKS: Area = [-45, 31, -82, 61];
// Disneyland Drive cuts off the parks' corner to the north-west.
const CORNER = { x: -41.5, z: -61.5, west: 0.751, north: 0.66, out: 1.2 } as const;

const intoTown = (x: number, z: number): number => {
    const [west, east, north, south] = PARKS;
    const corner = CORNER.out - CORNER.west * (x - CORNER.x) - CORNER.north * (z - CORNER.z);
    return Math.max(west - x, x - east, north - z, z - south, corner);
};
const faded = (depth: number): number => Math.min(Math.max(depth / FADE + 0.5, 0), 1);

// From 0, where lamps go down with the parks, to 1, where they stay on.
export const litLate = (x: number, z: number): number =>
    faded(
        Math.min(
            intoTown(x, z),
            ...DARK_TOO.map(([west, east, north, south]) =>
                Math.max(west - x, x - east, north - z, z - south),
            ),
        ),
    );
const float = (value: number) => value.toFixed(3);
const outsideShader = (area: Area, at: string): string => {
    const [west, east, north, south] = area.map(float);
    return `max(max(${west} - ${at}.x, ${at}.x - ${east}), max(${north} - ${at}.y, ${at}.y - ${south}))`;
};
const intoTownShader = (at: string): string => {
    const corner = `${float(CORNER.out)} - dot(${at} - vec2(${float(CORNER.x)}, ${float(CORNER.z)}), vec2(${float(CORNER.west)}, ${float(CORNER.north)}))`;
    return `max(${outsideShader(PARKS, at)}, ${corner})`;
};
// The same sum for a shader, where `at` is a vec2 of x and z.
export const litLateShader = (at: string): string =>
    `clamp(${[intoTownShader(at), ...DARK_TOO.map((area) => outsideShader(area, at))].reduce(
        (all, depth) => `min(${all}, ${depth})`,
    )} / ${float(FADE)} + .5, 0., 1.)`;

export const onHotelGrounds = (x: number, z: number): boolean =>
    HOTEL_GROUNDS.some((area) => inside(x, z, area));

const forGuests = (line: Flat): boolean =>
    points(line).every(({ x, y }) => onHotelGrounds(x, y) || inside(x, y, TRAM_STOP));

export const hotelPaths = ({ surroundings }: ResortMap): readonly Flat[] =>
    surroundings.paths.filter(forGuests);
export const hotelPlazas = ({ surroundings }: ResortMap): readonly Flat[] =>
    surroundings.plazas.filter(forGuests);
export const hotelPools = ({ surroundings }: ResortMap): readonly Flat[] =>
    surroundings.pools.filter((outline) =>
        points(outline).every(({ x, y }) => onHotelGrounds(x, y)),
    );
