import type { Object3D } from 'three';

import type { Flat } from '../map/types';
import { addDisneylandHotel, disneylandHotelFootprints } from './disneyland-hotel';
import {
    addDowntownDisney,
    downtownDisneyCovers,
    downtownDisneyFootprints,
} from './downtown-disney';
import { addEasternGateway, easternGatewayFootprints } from './eastern-gateway';
import {
    addGrandCalifornian,
    grandCalifornianCovers,
    grandCalifornianFootprints,
} from './grand-californian';
import { grown } from './outline';
import { createPieces, type Pieces } from './pieces';
import type { Uniforms } from './materials';
import { addParkingStructures, parkingFootprints } from './parking-structures';
import { addTramStations, stationFootprints } from './tram-stations';
import { addPixarPlaceHotel, pixarPlaceFootprints } from './pixar-place-hotel';

export function addResortWest(pieces: Pieces): void {
    addDisneylandHotel(pieces);
    addPixarPlaceHotel(pieces);
    addParkingStructures(pieces);
    addTramStations(pieces);
    addEasternGateway(pieces);
    addDowntownDisney(pieces);
    addGrandCalifornian(pieces);
}

// The hotels and parking structures west of the parks, as one mesh.
export function createResortWest(uniforms: Uniforms): Object3D {
    const pieces = createPieces({ windowed: true, rooted: true });
    addResortWest(pieces);
    return pieces.build(uniforms);
}

export const resortWestFootprints = (): readonly Flat[] => [
    ...disneylandHotelFootprints(),
    ...pixarPlaceFootprints(),
    ...parkingFootprints(),
    ...stationFootprints(),
    ...easternGatewayFootprints(),
    ...downtownDisneyFootprints(),
    ...grandCalifornianFootprints(),
];

// How far a plant spreads from where it stands.
const PLANT = 0.15;

// All that is built round Downtown Disney, with its eaves, cloths and pergolas, where nothing should grow.
export const resortWestRoofs = (): readonly Flat[] =>
    [
        ...downtownDisneyFootprints(),
        ...downtownDisneyCovers(),
        ...grandCalifornianFootprints(),
        ...grandCalifornianCovers(),
    ].map((outline) => grown(outline, PLANT));
