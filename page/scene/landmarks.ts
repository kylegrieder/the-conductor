import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, type Object3D } from 'three';

import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import { createAstroRockets } from './astro-orbitor';
import { addGrizzlyPeak, FACING } from './grizzly-peak';
import type { Uniforms } from './materials';
import { matterhornGeometry } from './matterhorn';
import { createPalARound } from './pal-a-round';
import { createPieces, type Put } from './pieces';
import { createProps } from './props';
import { addSpaceMountain } from './space-mountain';

function addGuardiansTower(put: Put): void {
    put(new BoxGeometry(4.2, 1.7, 4.4), '#8a7a6a', [0, 0.85, 0]);
    put(new BoxGeometry(3.1, 5.4, 2.7), '#a8703c', [0, 2.9, 0.2]);
    put(new BoxGeometry(2.2, 1.2, 2), '#c9873e', [0, 6.1, 0.2]);
    put(new CylinderGeometry(0.5, 1, 1, 10), '#e0a24a', [0, 7.1, 0.2]);
    for (let i = 0; i < 6; i++) {
        const pipe = i % 2 ? '#4e9a9a' : '#d9b25a';
        put(new CylinderGeometry(0.13, 0.13, 5.8, 8), pipe, [-1.45 + i * 0.58, 3, 1.62]);
        put(new ConeGeometry(0.17, 1, 8), '#d9b25a', [-1.4 + i * 0.56, 6.1, 1.4]);
    }
    for (let i = 0; i < 4; i++) {
        put(new BoxGeometry(3.4, 0.16, 3), '#5f4a3a', [0, 1.8 + i * 1.15, 0.2]);
    }
}

export function placeOf(map: ResortMap, name: string): { readonly x: number; readonly z: number } {
    const ride = RIDES.find((known) => known.name === name);
    const place = map.rides.find(({ id }) => id === ride?.id);
    if (!place) throw new Error(`${name} is not on the map`);
    return place;
}

export interface Landmarks {
    readonly object: Object3D;
    readonly solid: Object3D;
    move(seconds: number): void;
}

export function createLandmarks(map: ResortMap, uniforms: Uniforms): Landmarks {
    const pieces = createPieces();
    const { matterhorn, space, grizzly, guardians } = map.landmarks;
    pieces.group(matterhorn[0], matterhorn[1])(matterhornGeometry(), 'painted', [0, 0, 0]);
    addGrizzlyPeak(pieces.group(grizzly[0], grizzly[1], 1, { turn: FACING }));
    addSpaceMountain(pieces.group(space[0], space[1]), space[2]);
    addGuardiansTower(pieces.group(guardians[0], guardians[1]));

    const solid = new Group().add(pieces.build(uniforms), createProps(map, uniforms));
    const { object: pier, move } = createPalARound(uniforms);
    const { x, z } = placeOf(map, 'Pixar Pal-A-Round');
    pier.position.set(x, 2.85, z);
    // The mapped wheel runs from north-west to south-east.
    pier.rotation.y = -0.7;
    const rockets = createAstroRockets(uniforms);
    const orbitor = placeOf(map, 'Astro Orbitor');
    rockets.object.position.set(orbitor.x, 0, orbitor.z);
    return {
        object: new Group().add(solid, pier, rockets.object),
        solid,
        move(seconds) {
            move(seconds);
            rockets.move(seconds);
        },
    };
}
