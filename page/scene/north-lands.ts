import type { Mesh } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { addBlackSpireOutpost, outpostFootprints, outpostRoofs } from './black-spire-outpost';
import { addBlackSpireRocks, blackSpireRockFootprints } from './black-spire-rocks';
import { addFalconBerth, falconFootprints, falconRoofs } from './falcon-berth';
import { addGadgetStation, gadgetFootprints, gadgetRoofs } from './gadget-coaster';
import { mallFootprints, mallRoofs } from './mall-gardens';
import type { Uniforms } from './materials';
import { createPieces } from './pieces';
import { addResistanceForest, forestFootprints, forestRoofs } from './resistance-forest';
import { boatFootprint } from './toontown-boat';
import { addSpireYard, yardFootprints } from './spire-yard';
import { pavilionRoofs } from './dumbo-pavilion';
import { addToontownDowntown, downtownFootprints, downtownRoofs } from './toontown-downtown';
import { addToontownHills, hillFootprints } from './toontown-hills';
import { addToontownHouses, houseFootprints } from './toontown-houses';
import { addToontownPark, parkFootprints, parkRoofs } from './toontown-park';
import { addToontownRailway, toonRailwayFootprints, toonRailwayRoofs } from './toontown-railway';
import { addToontownRoofs } from './toontown-roofs';
import { addToontownTheater, theaterFootprints, theaterRoofs } from './toontown-theater';

// Star Wars: Galaxy's Edge and Mickey's Toontown, as one mesh.
export function createNorthLands(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    addBlackSpireRocks(pieces);
    addFalconBerth(pieces);
    addBlackSpireOutpost(pieces, map);
    addResistanceForest(pieces);
    addSpireYard(pieces);
    addToontownRailway(pieces, map);
    addToontownTheater(pieces);
    addToontownHills(pieces);
    addToontownPark(pieces);
    addToontownHouses(pieces);
    addToontownDowntown(pieces);
    addToontownRoofs(pieces);
    addGadgetStation(pieces);
    return pieces.build(uniforms);
}

// What nobody can walk through in these lands.
export const northFootprints = (map: ResortMap): readonly Flat[] => [
    ...blackSpireRockFootprints(),
    ...falconFootprints(),
    ...outpostFootprints(),
    ...forestFootprints(),
    ...yardFootprints(),
    ...toonRailwayFootprints(map),
    ...theaterFootprints(),
    ...hillFootprints(),
    ...parkFootprints(),
    ...houseFootprints(),
    ...downtownFootprints(),
    ...gadgetFootprints(),
    ...mallFootprints(),
    ...map.props.filter(({ kind }) => kind === 'boat').map(boatFootprint),
];

// Roofs and bridges that guests walk under but nothing grows through.
export const northRoofs = (map: ResortMap): readonly Flat[] => [
    ...pavilionRoofs(),
    ...mallRoofs(),
    ...falconRoofs(),
    ...outpostRoofs(),
    ...forestRoofs(),
    ...toonRailwayRoofs(map),
    ...theaterRoofs(),
    ...parkRoofs(),
    ...downtownRoofs(),
    ...gadgetRoofs(),
];
