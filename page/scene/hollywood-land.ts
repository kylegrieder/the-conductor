import type { Mesh } from 'three';

import type { Flat } from '../map/types';
import {
    addGuardiansTower,
    guardiansTowerFootprints,
    guardiansTowerRoofs,
} from './guardians-tower';
import { addCampusDetails, campusDetailFootprints, campusDetailRoofs } from './campus-details';
import { addCampusProps, campusPropFootprints } from './campus-props';
import { addCampusHalls, hallFootprints, hallRoofs } from './campus-halls';
import { addHeadquarters, headquartersFootprints, headquartersRoofs } from './campus-headquarters';
import { addCampusWorks, worksFootprints } from './campus-works';
import { addDoorPile, doorPileFootprints, doorPileRoofs } from './door-pile';
import { addHollywoodArches, archFootprints, archRoofs } from './hollywood-arch';
import { addHollywoodBacklot, backlotFootprints, backlotRoofs } from './hollywood-backlot';
import { addHollywoodBoulevard, boulevardFootprints, boulevardRoofs } from './hollywood-boulevard';
import {
    addHyperionTheater,
    hyperionTheaterFootprints,
    hyperionTheaterRoofs,
} from './hyperion-theater';
import type { Uniforms } from './materials';
import { createPieces, type Pieces } from './pieces';
import { addStoneCourt, courtFootprints, courtRoofs } from './stone-court';
import { addWebWorkshop, webFootprints, webRoofs } from './web-workshop';

export function addHollywood(pieces: Pieces): void {
    addHollywoodBoulevard(pieces);
    addHollywoodArches(pieces);
    addHyperionTheater(pieces);
    addHollywoodBacklot(pieces);
    addDoorPile(pieces);
    addGuardiansTower(pieces);
    addHeadquarters(pieces);
    addWebWorkshop(pieces);
    addCampusHalls(pieces);
    addCampusDetails(pieces);
    addCampusProps(pieces);
    addStoneCourt(pieces);
    addCampusWorks(pieces);
}

// Hollywood Land and Avengers Campus, as one mesh.
export function createHollywood(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    addHollywood(pieces);
    return pieces.build(uniforms);
}

const FOOTPRINTS: readonly Flat[] = [
    ...boulevardFootprints(),
    ...archFootprints(),
    ...hyperionTheaterFootprints(),
    ...backlotFootprints(),
    ...doorPileFootprints(),
    ...guardiansTowerFootprints(),
    ...headquartersFootprints(),
    ...webFootprints(),
    ...hallFootprints(),
    ...campusDetailFootprints(),
    ...campusPropFootprints(),
    ...courtFootprints(),
    ...worksFootprints(),
];
const ROOFS: readonly Flat[] = [
    ...boulevardRoofs(),
    ...archRoofs(),
    ...hyperionTheaterRoofs(),
    ...backlotRoofs(),
    ...doorPileRoofs(),
    ...guardiansTowerRoofs(),
    ...headquartersRoofs(),
    ...webRoofs(),
    ...hallRoofs(),
    ...campusDetailRoofs(),
    ...courtRoofs(),
];

// What nobody can walk through, and what they walk under but nothing grows through.
export const hollywoodFootprints = (): readonly Flat[] => FOOTPRINTS;
export const hollywoodRoofs = (): readonly Flat[] => ROOFS;
