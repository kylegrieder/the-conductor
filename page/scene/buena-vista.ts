import type { Mesh } from 'three';

import type { Flat } from '../map/types';
import { addBuenaEast, buenaEastFootprints, buenaEastRoofs } from './buena-east';
import { addBuenaFurniture, furnitureFootprints } from './buena-furniture';
import { addBuenaSigns } from './buena-signs';
import { addBuenaWest, buenaWestFootprints, buenaWestRoofs } from './buena-west';
import { addCarthayCircle, carthayFootprints, carthayRoofs } from './carthay-circle';
import { addCircleFountain, fountainFootprints } from './circle-fountain';
import { addElias, eliasFootprints, eliasRoofs } from './elias';
import { addEntranceGate, gateFootprints, gateRoofs } from './entrance-gate';
import { addEsplanade, esplanadeFootprints, esplanadeRoofs } from './esplanade';
import { addHyperionBridge, hyperionFootprints, hyperionRoofs } from './hyperion-bridge';
import type { Uniforms } from './materials';
import { addOswalds, oswaldsFootprints, oswaldsRoofs } from './oswalds';
import { createPieces, type Pieces } from './pieces';
import { addTrunks } from './street-trees';
import { addTrolleyRails, trolleyFootprints } from './trolley-rails';

export function addBuenaVista(pieces: Pieces): void {
    addEntranceGate(pieces);
    addHyperionBridge(pieces);
    addCarthayCircle(pieces);
    addCircleFountain(pieces);
    addBuenaWest(pieces);
    addBuenaEast(pieces);
    addElias(pieces);
    addOswalds(pieces);
    addBuenaSigns(pieces);
    addTrolleyRails(pieces.group(0, 0));
    addBuenaFurniture(pieces);
    addEsplanade(pieces);
    addTrunks(pieces);
}

// The Esplanade, the park's entrance and Buena Vista Street, as one mesh.
export function createBuenaVista(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    addBuenaVista(pieces);
    return pieces.build(uniforms);
}

const FOOTPRINTS: readonly Flat[] = [
    ...gateFootprints(),
    ...hyperionFootprints(),
    ...carthayFootprints(),
    ...fountainFootprints(),
    ...buenaWestFootprints(),
    ...buenaEastFootprints(),
    ...eliasFootprints(),
    ...oswaldsFootprints(),
    ...trolleyFootprints(),
    ...furnitureFootprints(),
    ...esplanadeFootprints(),
];
const ROOFS: readonly Flat[] = [
    ...gateRoofs(),
    ...hyperionRoofs(),
    ...carthayRoofs(),
    ...buenaWestRoofs(),
    ...buenaEastRoofs(),
    ...eliasRoofs(),
    ...oswaldsRoofs(),
    ...esplanadeRoofs(),
];

// What nobody can walk through, and what they walk under but nothing grows through.
export const buenaFootprints = (): readonly Flat[] => FOOTPRINTS;
export const buenaRoofs = (): readonly Flat[] => ROOFS;
