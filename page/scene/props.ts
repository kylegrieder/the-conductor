import { BoxGeometry, CylinderGeometry, type Mesh } from 'three';

import type { PropKind, ResortMap } from '../map/types';
import * as california from './california-models';
import { HEIGHT_SCALE } from './building-mesh';
import { carthay } from './carthay-tower';
import type { Uniforms } from './materials';
import * as disneyland from './disneyland-models';
import { zephyrTower } from './golden-zephyr';
import { createPieces, type Put } from './pieces';
import { swingsTrunk } from './silly-swings';
import { smallworld } from './small-world';
import { echelon } from './first-order-shuttle';
import * as starships from './starships';
import * as tomorrowland from './tomorrowland-models';
import { boat } from './toontown-boat';
import { greattree } from './treehouse';

const PANEL = '#8c8c86';
const DARK = '#2c3036';

// Every model faces along +z, and is as long in tens of metres as the real one.
function plane(put: Put): void {
    put(new CylinderGeometry(0.07, 0.03, 0.8, 8).rotateX(Math.PI / 2), '#f0c23a', [0, 0.2, 0]);
    put(new BoxGeometry(1, 0.025, 0.17), '#f0c23a', [0, 0.23, 0.14]);
    put(new BoxGeometry(0.34, 0.02, 0.1), '#c23b2e', [0, 0.22, -0.36]);
    put(new BoxGeometry(0.02, 0.15, 0.1), '#c23b2e', [0, 0.28, -0.36]);
    put(new CylinderGeometry(0.13, 0.13, 0.01, 12).rotateX(Math.PI / 2), PANEL, [0, 0.2, 0.42]);
    put(new BoxGeometry(0.16, 0.18, 0.08), DARK, [0, 0.09, 0.16]);
}

const MODELS: Readonly<Record<PropKind, (put: Put) => void>> = {
    plane,
    boat,
    greattree,
    ...starships,
    echelon,
    ...california,
    swings: swingsTrunk,
    zephyr: zephyrTower,
    carthay,
    ...disneyland,
    smallworld,
    ...tomorrowland,
};

export function createProps(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
    for (const { kind, x, z, turn, base } of map.props) {
        MODELS[kind](pieces.group(x, z, 1, { turn, base: base * HEIGHT_SCALE }));
    }
    return pieces.build(uniforms);
}
