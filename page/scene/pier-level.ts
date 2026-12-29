import { METRE } from './levels';

// How high the deck of Pixar Pier is, where its bridge, plaza and boardwalk all lie.
export const DECK = 0.3;
export const above = (metres: number): number => DECK + metres * METRE;

// The height survey counts metres from the water's side of the pier, below its deck.
const DECK_SURVEYED = 4.6;
export const surveyed = (metres: number): number => above(metres - DECK_SURVEYED);
