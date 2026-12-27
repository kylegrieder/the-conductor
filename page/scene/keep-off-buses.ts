import type { ResortMap } from '../map/types';
import { BUS_SIZE, busRoads } from './bus-line';
import { keepsOffSpots } from './keep-off-spots';

// Wide enough for the corners of a long bus, which swing out in a bend.
const CLEAR = BUS_SIZE.coach.width / 2 + 0.12;

// Tells whether a straight walk stays off every road that the buses use.
export const keepsOffBuses = (map: ResortMap): ReturnType<typeof keepsOffSpots> =>
    keepsOffSpots(busRoads(map).map(({ x, z }) => [x, z, CLEAR]));
