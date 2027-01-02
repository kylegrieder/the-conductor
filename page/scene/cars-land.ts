import type { Mesh } from 'three';

import type { Flat, PropKind, ResortMap } from '../map/types';
import { addCadillacRange, rangeFootprints } from './cadillac-range';
import { addCarsRides, carsRidesFootprints } from './cars-rides';
import { addCarsRoofs } from './cars-roofs';
import { addCarsSigns, carsSignFootprints } from './cars-signs';
import { addFlosCafe, flosFootprints, flosRoofs } from './flos-cafe';
import type { Uniforms } from './materials';
import { circle, placed } from './outline';
import { addOrnamentValley, valleyFootprints, valleyRoofs } from './ornament-valley';
import { createPieces } from './pieces';
import { addRacersBridges, racersBridgeFootprints, racersBridgeRoofs } from './racers-bridges';
import { addRacersTrack, trackFootprints, trackRoofs } from './racers-track';
import { addRadiatorSprings, springsFootprints, springsRoofs } from './radiator-springs';
import { addRoute66, route66Footprints } from './route-66';
import { addRouteSigns, routeSignFootprints } from './route-66-signs';
import { addShowBuildingRoof } from './racers-show-building';

// Radiator Springs, its racers' road and the Cadillac Range, as one mesh.
export function createCarsLand(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    const put = pieces.group(0, 0);
    addCarsRoofs(put);
    addRacersTrack(put);
    addCadillacRange(put);
    addOrnamentValley(put);
    addShowBuildingRoof(put);
    addRacersBridges(pieces);
    addFlosCafe(pieces);
    addRadiatorSprings(pieces);
    addCarsRides(pieces);
    addRoute66(pieces);
    addRouteSigns(pieces);
    addCarsSigns(pieces);
    return pieces.build(uniforms);
}

const FOOTPRINTS: readonly Flat[] = [
    ...trackFootprints(),
    ...rangeFootprints(),
    ...valleyFootprints(),
    ...racersBridgeFootprints(),
    ...flosFootprints(),
    ...springsFootprints(),
    ...carsRidesFootprints(),
    ...route66Footprints(),
    ...routeSignFootprints(),
    ...carsSignFootprints(),
];

// The land's own models that the map places: a radius, or half a width and how far back and front.
const SIZES: Readonly<
    Partial<Record<PropKind, number | readonly [half: number, back: number, front: number]>>
> = {
    cone: 0.42,
    tirestack: 0.24,
    geodesic: 0.67,
    quonset: [0.58, 0.56, 0.6],
    courthouse: [0.74, 0.56, 0.74],
};

// What nobody can walk through in Cars Land.
export const carsFootprints = (map: ResortMap): readonly Flat[] => [
    ...FOOTPRINTS,
    ...map.props.flatMap(({ kind, x, z, turn }): Flat[] => {
        const size = SIZES[kind];
        if (!size) return [];
        if (typeof size === 'number') return [circle(x, z, size)];
        const [half, back, front] = size;
        const corners = [
            [-half, -back],
            [half, -back],
            [half, front],
            [-half, front],
        ] as const;
        return [placed({ x, z, turn }, corners)];
    }),
];

// Bridges, canopies and overhangs that guests walk under but nothing grows through.
export const carsRoofs = (): readonly Flat[] => [
    ...trackRoofs(),
    ...valleyRoofs(),
    ...racersBridgeRoofs(),
    ...flosRoofs(),
    ...springsRoofs(),
];
