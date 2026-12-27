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

// Downtown Disney and the Grand Californian, which stay lit with the western hotels after the parks close.
const LIT_LATE: readonly Area[] = [
    [-120, -45, -200, 200],
    [-50, -14.5, -9, 8.5],
    [-50, -20.6, 5, 22],
    [-50, -29.5, 18, 29],
];
// How far the late light takes to fade out at its edges.
const FADE = 1.6;

// From 0, where lamps go down with the parks, to 1, where they stay on.
export const litLate = (x: number, z: number): number =>
    Math.max(
        ...LIT_LATE.map(([west, east, north, south]) =>
            Math.min(
                Math.max(Math.min(x - west, east - x, z - north, south - z) / FADE + 0.5, 0),
                1,
            ),
        ),
    );
const float = (value: number) => value.toFixed(2);
// The same sum for a shader, where `at` is a vec2 of x and z.
export const litLateShader = (at: string): string =>
    LIT_LATE.map(
        ([west, east, north, south]) =>
            `clamp(min(min(${at}.x - ${float(west)}, ${float(east)} - ${at}.x), min(${at}.y - ${float(north)}, ${float(south)} - ${at}.y)) / ${float(FADE)} + .5, 0., 1.)`,
    ).reduce((all, area) => `max(${all}, ${area})`);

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
