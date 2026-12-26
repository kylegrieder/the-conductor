import { BoxGeometry, ConeGeometry, CylinderGeometry, type Mesh } from 'three';

import type { PropKind, ResortMap } from '../map/types';
import * as california from './california-models';
import { HEIGHT_SCALE } from './building-mesh';
import { carthay } from './carthay-tower';
import type { Uniforms } from './materials';
import * as disneyland from './disneyland-models';
import { createPieces, type Put } from './pieces';
import * as starships from './starships';
import * as tomorrowland from './tomorrowland-models';
import { boat } from './toontown-boat';
import { greattree } from './treehouse';

const PANEL = '#8c8c86';
const DARK = '#2c3036';
const SIDES = [-1, 1] as const;

// Every model faces along +z, and is as long in tens of metres as the real one.
function quinjet(put: Put): void {
    put(new CylinderGeometry(0.05, 0.17, 0.9, 6).rotateX(Math.PI / 2), '#4d565f', [0, 0.18, 0.05]);
    put(new BoxGeometry(0.12, 0.06, 0.24), DARK, [0, 0.27, 0.25]);
    for (const side of SIDES) {
        put(new BoxGeometry(0.5, 0.03, 0.28), '#5d6871', [side * 0.32, 0.2, -0.22], (wing) => {
            wing.rotation.y = side * 0.45;
        });
        put(new BoxGeometry(0.03, 0.24, 0.18), '#5d6871', [side * 0.14, 0.3, -0.42]);
        put(new BoxGeometry(0.05, 0.12, 0.3), DARK, [side * 0.12, 0.06, 0]);
    }
}

function plane(put: Put): void {
    put(new CylinderGeometry(0.07, 0.03, 0.8, 8).rotateX(Math.PI / 2), '#f0c23a', [0, 0.2, 0]);
    put(new BoxGeometry(1, 0.025, 0.17), '#f0c23a', [0, 0.23, 0.14]);
    put(new BoxGeometry(0.34, 0.02, 0.1), '#c23b2e', [0, 0.22, -0.36]);
    put(new BoxGeometry(0.02, 0.15, 0.1), '#c23b2e', [0, 0.28, -0.36]);
    put(new CylinderGeometry(0.13, 0.13, 0.01, 12).rotateX(Math.PI / 2), PANEL, [0, 0.2, 0.42]);
    put(new BoxGeometry(0.16, 0.18, 0.08), DARK, [0, 0.09, 0.16]);
}

function watertower(put: Put): void {
    for (const x of SIDES) {
        for (const z of SIDES) {
            put(new BoxGeometry(0.04, 1.5, 0.04), PANEL, [x * 0.18, 0.75, z * 0.18]);
        }
    }
    put(new CylinderGeometry(0.29, 0.29, 0.5, 16), '#e4dcc8', [0, 1.7, 0]);
    put(new ConeGeometry(0.33, 0.24, 16), '#a8483a', [0, 2.07, 0]);
}

const MODELS: Readonly<Record<PropKind, (put: Put) => void>> = {
    quinjet,
    plane,
    boat,
    watertower,
    greattree,
    ...starships,
    ...california,
    carthay,
    ...disneyland,
    ...tomorrowland,
};

export function createProps(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces();
    for (const { kind, x, z, turn, base } of map.props) {
        MODELS[kind](pieces.group(x, z, 1, { turn, base: base * HEIGHT_SCALE }));
    }
    return pieces.build(uniforms);
}
