import { Group, type Object3D } from 'three';

import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import type { RideLook } from '../../shared/park-now';
import { createAstroRockets } from './astro-orbitor';
import { addGrizzlyPeak, FACING } from './grizzly-peak';
import { createGuardiansRide } from './guardians-ride';
import type { Uniforms } from './materials';
import { matterhornGeometry } from './matterhorn';
import { addMatterhornDetails } from './matterhorn-details';
import { addMatterhornTrack } from './matterhorn-track';
import { createMonstroLife } from './monstro';
import { createPalARound } from './pal-a-round';
import { createPieces } from './pieces';
import { createProps } from './props';
import { addSpaceMountain } from './space-mountain';
import { createWhirls } from './whirl';
import { WHIRLS } from './whirling-rides';

export function placeOf(map: ResortMap, name: string): { readonly x: number; readonly z: number } {
    const ride = RIDES.find((known) => known.name === name);
    const place = map.rides.find(({ id }) => id === ride?.id);
    if (!place) throw new Error(`${name} is not on the map`);
    return place;
}

export interface Landmarks {
    readonly object: Object3D;
    readonly solid: Object3D;
    show(looks: readonly RideLook[]): void;
    move(seconds: number): void;
}

export function createLandmarks(map: ResortMap, uniforms: Uniforms): Landmarks {
    const pieces = createPieces();
    const { matterhorn, space, grizzly } = map.landmarks;
    pieces.group(matterhorn[0], matterhorn[1])(matterhornGeometry(), 'painted', [0, 0, 0]);
    addMatterhornDetails(pieces.group(0, 0));
    addMatterhornTrack(pieces.group(0, 0));
    addGrizzlyPeak(pieces.group(grizzly[0], grizzly[1], 1, { turn: FACING }));
    addSpaceMountain(pieces.group(space[0], space[1]), space[2]);

    const solid = new Group().add(pieces.build(uniforms), createProps(map, uniforms));
    const { object: pier, move } = createPalARound(uniforms);
    const { x, z } = placeOf(map, 'Pixar Pal-A-Round');
    pier.position.set(x, 2.85, z);
    // The mapped wheel runs from north-west to south-east.
    pier.rotation.y = -0.7;
    const rockets = createAstroRockets(uniforms);
    const orbitor = placeOf(map, 'Astro Orbitor');
    rockets.object.position.set(orbitor.x, 0, orbitor.z);
    const guardians = createGuardiansRide(uniforms);
    const monstro = createMonstroLife(uniforms);
    const whirls = createWhirls(WHIRLS, uniforms);
    return {
        object: new Group().add(
            solid,
            pier,
            rockets.object,
            guardians.object,
            monstro.object,
            whirls.object,
        ),
        solid,
        show(looks) {
            guardians.show(looks);
            whirls.show(looks);
        },
        move(seconds) {
            move(seconds);
            rockets.move(seconds);
            guardians.move(seconds);
            monstro.move(seconds);
            whirls.move(seconds);
        },
    };
}
