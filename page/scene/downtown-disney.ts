import type { Flat } from '../map/types';
import { addDowntownEast, downtownEastCovers, downtownEastFootprints } from './downtown-east';
import {
    addDowntownFurniture,
    downtownFurnitureCovers,
    downtownFurnitureFootprints,
} from './downtown-furniture';
import { addDowntownRoofs } from './downtown-roofs';
import { addDisneyStore, disneyStoreCovers } from './downtown-store';
import { addDowntownWest, downtownWestCovers, downtownWestFootprints } from './downtown-west';
import { addDowntownYards, downtownYardCovers, downtownYardFootprints } from './downtown-yards';
import type { Pieces } from './pieces';

// The shopping street from the plaza between the parks to the Disneyland Hotel.
export function addDowntownDisney(pieces: Pieces): void {
    addDisneyStore(pieces);
    addDowntownEast(pieces);
    addDowntownWest(pieces);
    addDowntownFurniture(pieces);
    addDowntownRoofs(pieces);
    addDowntownYards(pieces);
}

export const downtownDisneyFootprints = (): readonly Flat[] => [
    ...downtownEastFootprints(),
    ...downtownWestFootprints(),
    ...downtownFurnitureFootprints(),
    ...downtownYardFootprints(),
];

// What stands over open ground, where guests can walk but nothing should grow.
export const downtownDisneyCovers = (): readonly Flat[] => [
    ...downtownEastCovers(),
    ...downtownWestCovers(),
    ...downtownFurnitureCovers(),
    ...disneyStoreCovers(),
    ...downtownYardCovers(),
];
