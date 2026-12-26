import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

// The round stone arch where the path from the Big Thunder Trail enters the village.
export const GATE = { x: -14.14, z: -57.44, turn: 0.32 } as const;
const [WIDE, TALL, DEEP] = [1.24, 0.98, 0.62];
export const ARCH = { half: 0.27, spring: 0.36 } as const;

const [STONE, PALE, DARK, IRON] = ['#b39b76', '#cbb48e', '#2a241e', '#66625a'];

function addArch(put: Put): void {
    const shape = new Shape()
        .moveTo(-WIDE / 2, 0)
        .lineTo(-ARCH.half, 0)
        .lineTo(-ARCH.half, ARCH.spring)
        .absarc(0, ARCH.spring, ARCH.half, Math.PI, 0, true)
        .lineTo(ARCH.half, 0)
        .lineTo(WIDE / 2, 0)
        .lineTo(WIDE / 2, TALL)
        .lineTo(-WIDE / 2, TALL);
    const wall = new ExtrudeGeometry(shape, {
        depth: DEEP,
        bevelEnabled: false,
        curveSegments: 10,
    });
    put(wall, STONE, [0, 0, -DEEP / 2]);
    // A paler ring of stones round the opening, on both faces
    const ring = new Shape().absarc(0, ARCH.spring, ARCH.half + 0.1, 0, Math.PI, false);
    ring.lineTo(-ARCH.half, ARCH.spring);
    ring.absarc(0, ARCH.spring, ARCH.half, Math.PI, 0, true);
    for (const z of [-DEEP / 2 - 0.02, DEEP / 2 - 0.01]) {
        const stones = new ExtrudeGeometry(ring, {
            depth: 0.03,
            bevelEnabled: false,
            curveSegments: 10,
        });
        put(stones, PALE, [0, 0, z]);
    }
    put(new BoxGeometry(WIDE + 0.06, 0.07, DEEP + 0.08), PALE, [0, TALL + 0.02, 0]);
    for (const [x, z, size] of [
        [-0.1, 0.05, 0.15],
        [0.1, -0.08, 0.12],
        [0.02, 0.03, 0.1],
    ] as const) {
        const up = size === 0.1 ? 0.24 : 0.055 + size / 2;
        put(new BoxGeometry(size, size, size * 1.2), '#8c7b5e', [x, TALL + up, z]);
    }
}

// A tank hung with pipes on one side of the arch, and a domed tower on the other.
function addSides(put: Put): void {
    put(
        new CylinderGeometry(0.27, 0.3, 1.24, 14),
        STONE,
        [0.74, 0.62, 0.12],
        undefined,
        WALL.outpost,
    );
    put(new CylinderGeometry(0.31, 0.29, 0.07, 14), PALE, [0.74, 1.24, 0.12]);
    put(
        new SphereGeometry(0.27, 14, 3, 0, 7, 0, Math.PI / 2),
        '#82817d',
        [0.74, 1.26, 0.12],
        (dome) => {
            dome.scale.y = 0.6;
        },
    );
    put(new CylinderGeometry(0.2, 0.2, 0.34, 12), IRON, [-0.62, 0.8, 0.3]);
    put(new CylinderGeometry(0.14, 0.2, 0.1, 12), '#7f7c74', [-0.62, 1.02, 0.3]);
    put(new CylinderGeometry(0.2, 0.08, 0.12, 12), '#7f7c74', [-0.62, 0.57, 0.3]);
    put(new BoxGeometry(0.1, 0.05, 0.03), DARK, [-0.62, 0.84, 0.5]);
    addTimber(put, '#7a4a32', [-0.42, 0.72, 0.36], [0.46, 0.72, 0.36], 0.03);
}

export function addVillageGate(pieces: Pieces): void {
    const put = pieces.group(GATE.x, GATE.z, 1, { turn: GATE.turn });
    addArch(put);
    addSides(put);
}

export function gateFootprints(): readonly Flat[] {
    const side = (from: number, to: number) =>
        placed(GATE, [
            [from, -DEEP / 2],
            [to, -DEEP / 2],
            [to, DEEP / 2],
            [from, DEEP / 2],
        ]);
    const [x = 0, z = 0] = placed(GATE, [[0.74, 0.12]]);
    return [
        side(-WIDE / 2, -ARCH.half + 0.02),
        side(ARCH.half - 0.02, WIDE / 2),
        circle(x, z, 0.3),
    ];
}
