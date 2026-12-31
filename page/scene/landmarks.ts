import { Group, type Object3D } from 'three';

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
import { createPalARound, WHEEL } from './pal-a-round';
import { createPieces } from './pieces';
import { createProps } from './props';
import { addSpaceMountain } from './space-mountain';
import { keepHours, together } from './ride-hours';
import { createWhirls } from './whirl';
import { WHIRLS } from './whirling-rides';

// Its middle, away from where its queue starts.
const ORBITOR = { x: 6.6, z: -33.2 } as const;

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
    const { object: pier, move: turnWheel } = createPalARound(uniforms);
    pier.position.set(WHEEL.x, 2.85, WHEEL.z);
    // The mapped wheel runs from north-west to south-east.
    pier.rotation.y = -0.7;
    const rockets = createAstroRockets(uniforms);
    rockets.object.position.set(ORBITOR.x, 0, ORBITOR.z);
    const guardians = createGuardiansRide(uniforms);
    const monstro = createMonstroLife(uniforms);
    const whirls = createWhirls(WHIRLS, uniforms);
    const hours = together([
        keepHours('Pixar Pal-A-Round', (seconds, resting) => turnWheel(resting ? 0 : seconds)),
        keepHours('Astro Orbitor', (seconds, resting) => rockets.move(resting ? 0 : seconds)),
    ]);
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
            hours.show(looks);
            whirls.show(looks);
        },
        move(seconds) {
            hours.move(seconds);
            // Its lit doors would flash if they hurried along with a replay
            guardians.move(uniforms.time.value);
            monstro.move(seconds);
            whirls.move(seconds);
        },
    };
}
