import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addBlock } from './rock-shapes';
import { RUIN } from './black-spire-rocks';
import { addTimber } from './timber';

const [GREY, BLUE, BLACK, STEEL] = ['#b4b0a4', '#4f7fb5', '#26262a', '#6d6a63'];

// The gun turret at the way in to Rise of the Resistance, and the post its gantry reaches.
export const TURRET = { x: -38.24, z: -52.6, radius: 0.24, tall: 1.02 } as const;
export const DISH = { x: -38.62, z: -51.72 } as const;
const BEAM = 0.72;

function addTurret(put: Put): void {
    const { radius, tall } = TURRET;
    put(new CylinderGeometry(radius * 0.92, radius, tall, 16), GREY, [0, tall / 2, 0]);
    put(new CylinderGeometry(radius * 0.97, radius * 0.97, 0.2, 16), '#55524c', [
        0,
        tall - 0.22,
        0,
    ]);
    around(16, (angle) => {
        const at = [Math.sin(angle) * radius, tall - 0.22, Math.cos(angle) * radius] as const;
        put(new BoxGeometry(0.03, 0.2, 0.02), GREY, at, (rib) => {
            rib.rotation.y = angle;
        });
    });
    put(new CylinderGeometry(0.4, 0.27, 0.1, 16), GREY, [0, tall + 0.03, 0]);
    put(new CylinderGeometry(0.4, 0.4, 0.1, 16), '#c2beb2', [0, tall + 0.13, 0]);
    put(new CylinderGeometry(0.27, 0.4, 0.09, 16), GREY, [0, tall + 0.22, 0]);
    for (const angle of [0.5, 2.4, 4.4]) {
        const at = [Math.sin(angle) * 0.385, tall + 0.13, Math.cos(angle) * 0.385] as const;
        put(new BoxGeometry(0.2, 0.06, 0.04), BLUE, at, (patch) => {
            patch.rotation.y = angle;
        });
    }
    put(new BoxGeometry(0.3, 0.12, 0.2), BLACK, [0, tall + 0.3, 0]);
    for (const x of [-0.085, 0.085]) {
        addTimber(put, BLACK, [x, tall + 0.3, 0], [x, tall + 0.58, 0.36], 0.085);
        addTimber(put, STEEL, [x, tall + 0.58, 0.36], [x, tall + 0.66, 0.46], 0.06);
        addTimber(put, BLACK, [x, tall + 0.66, 0.46], [x, tall + 0.73, 0.55], 0.075);
    }
    put(new CylinderGeometry(0.006, 0.01, 0.42, 4), STEEL, [-0.24, tall + 0.44, -0.1]);
    put(new BoxGeometry(0.16, 0.3, 0.05), '#3a4550', [0, 0.17, radius * 0.97]);
}

function addGantry(put: Put): void {
    const { x, z } = TURRET;
    addTimber(put, GREY, [x, BEAM, z], [DISH.x, BEAM, DISH.z], 0.2, 0.09);
    addTimber(put, BLUE, [x, BEAM + 0.01, z], [DISH.x, BEAM + 0.01, DISH.z], 0.21, 0.03);
    put(new BoxGeometry(0.2, BEAM + 0.05, 0.2), GREY, [DISH.x, BEAM / 2, DISH.z]);
    put(new CylinderGeometry(0.03, 0.05, 0.14, 8), STEEL, [DISH.x, BEAM + 0.12, DISH.z]);
    put(new CylinderGeometry(0.2, 0.06, 0.07, 6), STEEL, [DISH.x, BEAM + 0.24, DISH.z], (dish) => {
        dish.rotation.set(0.5, 0, -0.5);
    });
}

// The packed earth under each fighter.
export const PADS = [
    { x: -35.1, z: -52.2, radius: 0.82 },
    { x: -37.3, z: -55.6, radius: 0.62 },
] as const;
const RUINS = [
    { at: [-34.35, -51.55], size: [0.5, 0.34], top: 0.42 },
    { at: [-34.1, -52.1], size: [0.3, 0.5], top: 0.3 },
    { at: [-38, -55.95], size: [0.36, 0.5], top: 0.5 },
    { at: [-36.95, -56.25], size: [0.6, 0.3], top: 0.36 },
    { at: [-40.85, -54.75], size: [0.4, 0.5], top: 0.6 },
    { at: [-39.15, -55.15], size: [0.6, 0.34], top: 0.5 },
] as const;
const CRATES = [
    [-34.55, -52.75, 0.13],
    [-34.4, -52.6, 0.1],
    [-36.85, -55.15, 0.11],
] as const;

export function addResistanceForest(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addTurret(pieces.group(TURRET.x, TURRET.z, 1, { turn: 0.9 }));
    addGantry(put);
    for (const { x, z, radius } of PADS) {
        put(new CylinderGeometry(radius, radius + 0.05, 0.03, 14), '#b08a62', [x, 0.015, z]);
    }
    RUINS.forEach(({ at, size, top }) => addBlock(put, at, size, [0, top], RUIN));
    CRATES.forEach(([x, z, size]) =>
        put(new BoxGeometry(size, size, size), '#7d7a64', [x, size / 2, z]),
    );
}

export const forestFootprints = (): readonly Flat[] => [
    circle(TURRET.x, TURRET.z, TURRET.radius + 0.02),
    circle(DISH.x, DISH.z, 0.14),
    ...PADS.map(({ x, z, radius }) => circle(x, z, radius - 0.1)),
    ...RUINS.map(({ at: [x, z], size: [wide, deep] }) => circle(x, z, Math.max(wide, deep) * 0.6)),
    ...CRATES.map(([x, z, size]) => circle(x, z, size * 0.7)),
];
export const forestRoofs = (): readonly Flat[] => [
    circle((TURRET.x + DISH.x) / 2, (TURRET.z + DISH.z) / 2, 0.45),
];
