import { Color, Group, type Object3D } from 'three';

import type { Flat } from '../map/types';
import { addDisneylandHotel, disneylandHotelFootprints } from './disneyland-hotel';
import { createPieces, type Pieces } from './pieces';
import { instanced } from './instances';
import { litMaterial, type Uniforms } from './materials';
import {
    addParkingStructures,
    parkedCars,
    parkedShape,
    parkingFootprints,
} from './parking-structures';
import { addShopsWest, shopsWestFootprints } from './shops-west';
import { addTramStations, stationFootprints } from './tram-stations';
import { addPixarPlaceHotel, pixarPlaceFootprints } from './pixar-place-hotel';

export function addResortWest(pieces: Pieces): void {
    addDisneylandHotel(pieces);
    addPixarPlaceHotel(pieces);
    addParkingStructures(pieces);
    addTramStations(pieces);
    addShopsWest(pieces);
}

// The hotels and parking structures west of the parks, as one mesh with their parked cars.
export function createResortWest(uniforms: Uniforms): Object3D {
    const pieces = createPieces({ windowed: true });
    addResortWest(pieces);
    const cars = instanced(
        parkedShape(),
        litMaterial(uniforms, { surface: 'car', vertexColors: true }),
        parkedCars().map(({ at, turn, colour }) => {
            return { at, turn, size: [1, 1, 1], colour: new Color(colour) };
        }),
    );
    cars.castShadow = false;
    return new Group().add(pieces.build(uniforms), cars);
}

export const resortWestFootprints = (): readonly Flat[] => [
    ...disneylandHotelFootprints(),
    ...pixarPlaceFootprints(),
    ...parkingFootprints(),
    ...stationFootprints(),
    ...shopsWestFootprints(),
];
