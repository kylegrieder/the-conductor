import type { Flat } from '../map/types';
import { addDowntownEast, downtownEastFootprints } from './downtown-east';
import { addDowntownFurniture, downtownFurnitureFootprints } from './downtown-furniture';
import { addDisneyStore } from './downtown-store';
import { addDowntownWest, downtownWestFootprints } from './downtown-west';
import type { Pieces } from './pieces';

// The shopping street from the plaza between the parks to the Disneyland Hotel.
export function addDowntownDisney(pieces: Pieces): void {
    addDisneyStore(pieces);
    addDowntownEast(pieces);
    addDowntownWest(pieces);
    addDowntownFurniture(pieces);
}

export const downtownDisneyFootprints = (): readonly Flat[] => [
    ...downtownEastFootprints(),
    ...downtownWestFootprints(),
    ...downtownFurnitureFootprints(),
];
