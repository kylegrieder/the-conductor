import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    TorusGeometry,
} from 'three';

import type { Flat } from '../map/types';
import { PATIO } from './buena-east';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addUmbrella } from './umbrellas';

type Spot = readonly [x: number, z: number];

const GREEN = '#2f4a40';
// Street lamps with a square lantern, along both pavements and round the circle.
export const LAMPS: readonly Spot[] = [
    [-1.1, 5.25],
    [1.32, 5.2],
    [1.38, 6.6],
    [-0.36, 8.7],
    [1, 8.6],
    [-0.36, 10.7],
    [-0.36, 11.9],
    [1, 10.9],
    [0.86, 13.5],
    [-1.55, 13.75],
    [-3.1, 14.55],
    [-4.35, 16.1],
    [-3.55, 18.05],
    [-1.35, 18.45],
    [0.75, 15.4],
    [2.2, 15.4],
    [3.5, 16.7],
];

function addLamp(put: Put, [x, z]: Spot): void {
    put(new CylinderGeometry(0.011, 0.016, 0.4, 6), GREEN, [x, 0.2, z]);
    put(new CylinderGeometry(0.022, 0.03, 0.08, 6), GREEN, [x, 0.04, z]);
    put(new CylinderGeometry(0.03, 0.018, 0.07, 4), '#f3e6b8', [x, 0.435, z]);
    put(new ConeGeometry(0.036, 0.04, 4), GREEN, [x, 0.49, z]);
}

// The round planter in the little park, with a bronze pair of figures on a rock.
export const PLANTER = { x: 1.4, z: 14.35, radius: 0.29 } as const;

function addPlanter(pieces: Pieces): void {
    const put = pieces.group(PLANTER.x, PLANTER.z);
    put(new CylinderGeometry(0.28, 0.3, 0.07, 20), '#cfc4ae', [0, 0.035, 0]);
    put(new TorusGeometry(0.275, 0.018, 5, 20).rotateX(Math.PI / 2), '#e3d9c4', [0, 0.072, 0]);
    put(new CylinderGeometry(0.25, 0.25, 0.012, 20), '#5f7a45', [0, 0.074, 0]);
    put(new IcosahedronGeometry(0.1, 0), '#8f8472', [0, 0.1, 0]);
    for (const [x, tall] of [
        [-0.035, 0.17],
        [0.035, 0.12],
    ] as const) {
        put(new ConeGeometry(0.03, tall, 6), '#7a5a34', [x, 0.17 + tall / 2, 0]);
        put(new IcosahedronGeometry(0.022, 0), '#7a5a34', [x, 0.18 + tall, 0]);
    }
    around(10, (angle) => {
        const at = [Math.sin(angle) * 0.2, 0.09, Math.cos(angle) * 0.2] as const;
        put(new IcosahedronGeometry(0.028, 0), '#c8506a', at);
    });
}

const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [
    [-0.4, 8.98, Math.PI / 2],
    [1.03, 8.95, Math.PI / 2],
    [-0.4, 11.3, Math.PI / 2],
    [1.03, 10.55, Math.PI / 2],
];

export function addBuenaFurniture(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    LAMPS.forEach((lamp) => addLamp(put, lamp));
    PATIO.forEach(([x, z]) => addUmbrella(put, x, z, '#3f8a6a'));
    addPlanter(pieces);
    for (const [x, z, turn] of BENCHES) {
        const bench = pieces.group(x, z, 1, { turn });
        bench(new BoxGeometry(0.2, 0.014, 0.05), '#7a5638', [0, 0.05, 0]);
        for (const side of [-1, 1]) {
            bench(new BoxGeometry(0.014, 0.05, 0.045), GREEN, [side * 0.08, 0.025, 0]);
        }
    }
}

export const furnitureFootprints = (): readonly Flat[] => [
    ...LAMPS.map(([x, z]) => circle(x, z, 0.035)),
    circle(PLANTER.x, PLANTER.z, PLANTER.radius + 0.03),
    ...BENCHES.map(([x, z]): Flat => [
        ...[x - 0.03, z - 0.1, x + 0.03, z - 0.1],
        ...[x + 0.03, z + 0.1, x - 0.03, z + 0.1],
    ]),
];
