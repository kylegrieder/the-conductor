import type { Mesh } from 'three';

import type { Flat, MesaKind, ResortMap } from '../map/types';
import { addBayouCountry, bayouFootprints, bayouRoofs } from './bayou-country';
import { addBigThunder, stationRoofs, thunderFootprints } from './big-thunder';
import { addFrontierland, frontierlandFootprints, frontierlandRoofs } from './frontierland';
import type { Uniforms } from './materials';
import { addNorthBank, northBankFootprints } from './north-bank';
import { createPieces } from './pieces';
import { addRailroadTrestles, bankFootprints } from './railroad-trestles';
import { addKeelboat } from './river-boats';
import { addRiverBridges, bridgeFootprints } from './river-bridges';
import { addTiana, tianaFootprints } from './tiana';
import { addIsland, islandFootprints, islandRoofs } from './tom-sawyer-island';

// Frontierland, the Rivers of America and Bayou Country, as one mesh.
export function createRiverLands(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    const put = pieces.group(0, 0);
    addBigThunder(pieces);
    addTiana(pieces);
    addBayouCountry(pieces);
    addFrontierland(pieces);
    addIsland(pieces);
    addNorthBank(pieces);
    addKeelboat(pieces);
    addRiverBridges(put);
    addRailroadTrestles(put, map);
    return pieces.build(uniforms);
}

// What nobody can walk through in these lands.
export const riverFootprints = (map: ResortMap): readonly Flat[] => [
    ...thunderFootprints(),
    ...tianaFootprints(),
    ...bayouFootprints(),
    ...frontierlandFootprints(),
    ...islandFootprints(),
    ...northBankFootprints(),
    ...bridgeFootprints(),
    ...bankFootprints(map),
];

const ROCKS: ReadonlySet<MesaKind> = new Set(['thunder', 'bayou', 'castlerock']);

// The rockwork that the map knows as hills.
export const riverRocks = ({ mesas }: ResortMap): readonly Flat[] =>
    mesas.filter(({ kind }) => ROCKS.has(kind)).map(({ outline }) => outline);

// Roofs on posts, which guests walk under but nothing grows through.
export const riverRoofs = (): readonly Flat[] => [
    ...stationRoofs(),
    ...bayouRoofs(),
    ...frontierlandRoofs(),
    ...islandRoofs(),
];
