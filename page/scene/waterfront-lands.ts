import type { Mesh } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { addAirfield, airfieldFootprints } from './airfield';
import { streetRoofs } from './fransokyo-street';
import { courtRoofs } from './fransokyo-court';
import { terraceRoofs } from './fransokyo-terrace';
import { frontRoofs } from './fransokyo-fronts';
import { stationRoofs } from './coaster-station';
import { addGrizzlyRiver, riverRideFootprints, riverRideRoofs } from './grizzly-river';
import { addIncredicoaster, coasterFootprints } from './incredicoaster';
import type { Uniforms } from './materials';
import { addParadiseGardens, gardensFootprints, gardensRoofs } from './paradise-gardens';
import { addPierDecks, pierDeckFootprints, pierDeckRoofs } from './pier-decks';
import { addLamplightLounge, loungeFootprints } from './lamplight-lounge';
import { addPierCanopy, canopyFootprints, canopyRoofs } from './pier-canopy';
import { addPierGateway, gatewayFootprints, gatewayRoofs } from './pier-gateway';
import { addPierMidway, midwayFootprints, midwayRoofs } from './pier-midway';
import { addPierRoofs } from './pier-roofs';
import { addPierShops, shopFootprints } from './pier-shops';
import { createPieces } from './pieces';
import { addRedwoodCreek, redwoodFootprints, redwoodRoofs } from './redwood-creek';
import { addSanFransokyo, fransokyoFootprints } from './san-fransokyo';
import { addParasols, parasolPoles, parasolRoofs } from './waterfront-parasols';
import { addWinery, wineryFootprints } from './winery';
import { addWaterside, watersideFootprints, watersideRoofs } from './waterside';

// Pixar Pier, Paradise Gardens, San Fransokyo Square and Grizzly Peak, as one mesh.
export function createWaterfront(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    addIncredicoaster(pieces, map);
    addPierDecks(pieces);
    addPierGateway(pieces);
    addPierCanopy(pieces);
    addLamplightLounge(pieces);
    addPierShops(pieces);
    addPierMidway(pieces);
    addPierRoofs(pieces.group(0, 0));
    addParadiseGardens(pieces);
    addSanFransokyo(pieces);
    addGrizzlyRiver(pieces, map);
    addRedwoodCreek(pieces);
    addAirfield(pieces);
    addWaterside(pieces);
    addParasols(pieces);
    addWinery(pieces);
    return pieces.build(uniforms);
}

// What nobody can walk through in these lands.
export const waterfrontFootprints = (map: ResortMap): readonly Flat[] => [
    ...coasterFootprints(map),
    ...pierDeckFootprints(),
    ...gatewayFootprints(),
    ...canopyFootprints(),
    ...loungeFootprints(),
    ...shopFootprints(),
    ...midwayFootprints(),
    ...gardensFootprints(),
    ...fransokyoFootprints(),
    ...riverRideFootprints(map),
    ...redwoodFootprints(),
    ...airfieldFootprints(),
    ...watersideFootprints(),
    ...parasolPoles(),
    ...wineryFootprints(),
];

// Roofs and bridges that guests walk under but nothing grows through.
export const waterfrontRoofs = (): readonly Flat[] => [
    ...stationRoofs(),
    ...pierDeckRoofs(),
    ...gatewayRoofs(),
    ...canopyRoofs(),
    ...midwayRoofs(),
    ...gardensRoofs(),
    ...streetRoofs(),
    ...courtRoofs(),
    ...terraceRoofs(),
    ...frontRoofs(),
    ...riverRideRoofs(),
    ...redwoodRoofs(),
    ...watersideRoofs(),
    ...parasolRoofs(),
];
