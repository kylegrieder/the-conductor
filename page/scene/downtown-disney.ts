import type { Flat } from '../map/types';
import { HOURS } from './architecture';
import { addDowntownEast, downtownEastCovers, downtownEastFootprints } from './downtown-east';
import {
    addDowntownFurniture,
    downtownFurnitureCovers,
    downtownFurnitureFootprints,
} from './downtown-furniture';
import { addDowntownRoofs } from './downtown-roofs';
import { addDowntownSigns, type Sign } from './downtown-signs';
import { addDisneyStore, disneyStoreCovers } from './downtown-store';
import { addDowntownTrees, figCovers, figFootprints } from './downtown-trees';
import { addUnderpass, underpassFootprints } from './downtown-underpass';
import { addDowntownWest, downtownWestCovers, downtownWestFootprints } from './downtown-west';
import { addDowntownYards, downtownYardCovers, downtownYardFootprints } from './downtown-yards';
import { lightsOut, type Pieces } from './pieces';

// The shopping street from the plaza between the parks to the Disneyland Hotel.
export function addDowntownDisney(pieces: Pieces, signs?: readonly Sign[]): void {
    const stores = lightsOut(pieces, HOURS.untilEleven);
    addDisneyStore(lightsOut(pieces, HOURS.untilMidnight));
    addDowntownEast(stores);
    addDowntownWest(stores);
    addDowntownFurniture(pieces);
    addDowntownRoofs(stores);
    addDowntownYards(stores);
    addDowntownSigns(stores, signs);
    addDowntownTrees(pieces);
    addUnderpass(pieces);
}

export const downtownDisneyFootprints = (): readonly Flat[] => [
    ...downtownEastFootprints(),
    ...downtownWestFootprints(),
    ...downtownFurnitureFootprints(),
    ...downtownYardFootprints(),
    ...figFootprints(),
    ...underpassFootprints(),
];

// What stands over open ground, where guests can walk but nothing should grow.
export const downtownDisneyCovers = (): readonly Flat[] => [
    ...downtownEastCovers(),
    ...downtownWestCovers(),
    ...downtownFurnitureCovers(),
    ...disneyStoreCovers(),
    ...downtownYardCovers(),
    ...figCovers(),
];
