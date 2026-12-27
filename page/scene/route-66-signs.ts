import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox } from './boxes';
import { addNeon } from './neon';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { besideStreet, ROUTE_WIDTH } from './route-66';
import { addTimber } from './timber';

const [ORANGE, AMBER, POST] = ['#ff7a2c', '#ffb54a', '#7a4a34'];

export const MOTEL_SIGN = { x: 0.92, z: 35.32, turn: 2.26, high: 1.5 } as const;

// The motel's tall roadside sign, a cone that points at a yellow board, with its lettering left out.
export function addMotelSign(pieces: Pieces): void {
    const { x, z, turn } = MOTEL_SIGN;
    const put = pieces.group(x, z, 1, { turn });
    for (const side of [-0.16, 0.2])
        addBox(put, POST, [side - 0.025, side + 0.025], [0, 1.14], [-0.025, 0.025]);
    addBox(put, '#f0c64a', [-0.34, 0.42], [0.86, 1.16], [-0.035, 0.035]);
    addBox(put, '#2f3a40', [-0.4, 0.48], [0.68, 0.84], [-0.04, 0.04]);
    addBox(put, '#f4eee4', [-0.2, 0.28], [0.52, 0.64], [-0.03, 0.03]);
    for (const face of [-1, 1]) {
        const out = face * 0.045;
        addBox(put, '#bfe6ff', [-0.3, 0.38], [0.735, 0.785], [out - 0.004, out + 0.004], WALL.neon);
        addBox(put, '#e8542a', [-0.24, 0.32], [0.97, 1.04], [out - 0.004, out + 0.004], WALL.neon);
        addNeon(put, ORANGE, [
            [-0.34, 0.86, out],
            [-0.34, 1.16, out],
            [0.42, 1.16, out],
            [0.42, 0.86, out],
        ]);
    }
    put(new CylinderGeometry(0.03, 0.15, 0.34, 12), '#f0813c', [0.04, 1.33, 0]);
    put(new CylinderGeometry(0.073, 0.105, 0.09, 12), '#f4eee4', [0.04, 1.34, 0]);
    put(
        new TorusGeometry(0.152, 0.012, 4, 14).rotateX(Math.PI / 2),
        ORANGE,
        [0.04, 1.17, 0],
        undefined,
        WALL.neon,
    );
    // The curved arrow that leads in from the road
    const bend = Array.from({ length: 6 }, (_, i) => {
        const angle = Math.PI * (0.55 + i * 0.14);
        return [-0.3 + Math.cos(angle) * 0.22, 0.94 + Math.sin(angle) * 0.3, 0] as const;
    });
    const tip = [-0.385, 0.75, 0] as const;
    addNeon(put, AMBER, [...bend, tip], 0.03);
    addNeon(put, AMBER, [[-0.47, 0.82, 0], tip, [-0.44, 0.66, 0]], 0.03);
}

// Where the lane between Luigi's and the curios shop meets the street.
export const CROSSING = 12.1;
const SPAN = [-(ROUTE_WIDTH / 2 + 0.12), ROUTE_WIDTH / 2 + 0.12] as const;
const SPAN_HIGH = 0.92;
const spanPosts = SPAN.map((out) => besideStreet(CROSSING, out));

// The town's one traffic light, which only ever shows amber.
export function addTrafficLight(put: Put): void {
    const [a, b] = spanPosts;
    if (!a || !b) return;
    const [mx, mz] = besideStreet(CROSSING, 0);
    for (const [x, z] of spanPosts)
        addTimber(put, '#7a5236', [x, 0, z], [x, SPAN_HIGH + 0.04, z], 0.032);
    for (const [x, z] of spanPosts)
        addTimber(put, '#26241f', [x, SPAN_HIGH, z], [mx, SPAN_HIGH - 0.06, mz], 0.009);
    put(new BoxGeometry(0.09, 0.19, 0.09), '#d9a52c', [mx, SPAN_HIGH - 0.17, mz]);
    put(new CylinderGeometry(0.03, 0.055, 0.03, 8), '#b98a24', [mx, SPAN_HIGH - 0.065, mz]);
    for (const [y, colour] of [
        [SPAN_HIGH - 0.11, '#5a1f1a'],
        [SPAN_HIGH - 0.23, '#1f4a2c'],
    ] as const)
        put(new SphereGeometry(0.05, 8, 5).scale(1, 0.44, 1), colour, [mx, y, mz]);
    const lens = new SphereGeometry(0.058, 8, 5).scale(1, 0.48, 1);
    put(lens, '#ffc21f', [mx, SPAN_HIGH - 0.17, mz], undefined, WALL.neon);
}

const FILLMORE = { x: -3.62, z: 32.72 } as const;

// A peace sign on a post beside the dome, and the yellow banner over its stall.
export function addFillmoreSigns(put: Put): void {
    const { x, z } = FILLMORE;
    const [y, radius] = [0.56, 0.12];
    put(new CylinderGeometry(0.014, 0.018, y - radius, 5), POST, [x, (y - radius) / 2, z]);
    const across = [Math.SQRT1_2, Math.SQRT1_2] as const;
    const at = (out: number, up: number) =>
        [x + across[0] * out, y + up, z + across[1] * out] as const;
    const rim = Array.from({ length: 15 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        return at(Math.cos(angle) * radius, Math.sin(angle) * radius);
    });
    const purple = '#b06ae0';
    addNeon(put, purple, rim, 0.022);
    addNeon(put, purple, [at(0, radius), at(0, -radius)], 0.02);
    for (const side of [-1, 1])
        addNeon(put, purple, [at(0, 0), at(side * radius * 0.7, -radius * 0.7)], 0.02);
}

const SARGE = { x: -1.62, z: 34.12 } as const;

// The flag that flies outside the army surplus hut.
export function addFlagpole(put: Put): void {
    const { x, z } = SARGE;
    put(new CylinderGeometry(0.01, 0.015, 1.15, 6), '#d5d9da', [x, 0.575, z]);
    put(new SphereGeometry(0.018, 6, 5), '#d9b45a', [x, 1.16, z]);
    for (let i = 0; i < 5; i++)
        addBox(
            put,
            i % 2 ? '#f2f0ea' : '#b3342c',
            [x + 0.01, x + 0.3],
            [0.94 + i * 0.036, 0.976 + i * 0.036],
            [z - 0.004, z + 0.004],
        );
    addBox(put, '#2c3f78', [x + 0.01, x + 0.13], [1.02, 1.124], [z - 0.007, z + 0.007]);
}

// An upright tyre on a short post, as stands along the garage roof.
export function addTyreFinial(put: Put, x: number, y: number, z: number): void {
    put(new CylinderGeometry(0.012, 0.012, 0.08, 5), '#a8503a', [x, y + 0.04, z]);
    put(new TorusGeometry(0.04, 0.017, 5, 10), '#2a2a2c', [x, y + 0.12, z]);
}

export function addRouteSigns(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addMotelSign(pieces);
    addTrafficLight(put);
    addFillmoreSigns(put);
    addFlagpole(put);
}

export const routeSignFootprints = (): readonly Flat[] => {
    const { x, z, turn } = MOTEL_SIGN;
    return [
        ...[-0.16, 0.2].map((side) =>
            circle(x + Math.cos(turn) * side, z - Math.sin(turn) * side, 0.05),
        ),
        ...spanPosts.map(([px, pz]) => circle(px, pz, 0.035)),
        circle(FILLMORE.x, FILLMORE.z, 0.04),
        circle(SARGE.x, SARGE.z, 0.04),
    ];
};
