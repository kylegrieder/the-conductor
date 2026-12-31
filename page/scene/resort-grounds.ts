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
