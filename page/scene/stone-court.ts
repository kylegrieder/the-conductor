import { CylinderGeometry, OctahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, rectangle, type Span } from './boxes';
import { flatOf } from './flat-roofs';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { addTimber, type Point } from './timber';

const [STONE, WORN, GOLD, WOOD] = ['#b9ae9a', '#a2977f', '#b8914a', '#6d4a38'];

// The gateway on the walk into the court: an opening between two unlike pillars.
export const GATEWAY = { x: 7.78, z: 30.56, half: 0.2, under: 0.52, high: 0.9 } as const;

function addGateway(put: Put): void {
    const { x, z, half, under, high } = GATEWAY;
    const deep: Span = [z - 0.09, z + 0.09];
    addBox(put, STONE, [x - half - 0.18, x - half], [0, 0.72], deep);
    addBox(put, STONE, [x + half, x + half + 0.2], [0, high - 0.02], deep);
    addBox(put, STONE, [x - half - 0.18, x + half + 0.1], [under, 0.68], deep);
    addBox(put, WORN, [x - half - 0.22, x - half + 0.02], [0.68, 0.74], [z - 0.12, z + 0.12]);
    addBox(
        put,
        WORN,
        [x + half - 0.02, x + half + 0.24],
        [high - 0.05, high],
        [z - 0.12, z + 0.12],
    );
    for (const side of [-1, 1]) {
        const at = x + side * (half - 0.012);
        addBox(put, GOLD, [at - 0.012, at + 0.012], [0, under], [z - 0.105, z + 0.105]);
        const foot = x + side * (half + 0.1);
        addBox(put, WORN, [foot - 0.12, foot + 0.12], [0, 0.1], [z - 0.12, z + 0.12]);
    }
    addBox(put, GOLD, [x - half, x + half], [under - 0.025, under + 0.01], [z - 0.105, z + 0.105]);
}

// Broken walls: from and to along x or z, and how high each stands.
const WALLS: readonly (readonly [Span, Span, number])[] = [
    // The tall ruin along the south of the court
    [[7.96, 8.16], [31.84, 32.02], 0.44],
    [[8.14, 8.36], [31.84, 32.02], 0.66],
    [[8.34, 8.5], [31.82, 32.02], 0.82],
    [[8.48, 8.82], [31.84, 32.02], 0.7],
    [[8.8, 8.96], [31.82, 32.02], 0.86],
    [[8.94, 9.18], [31.84, 32.02], 0.58],
    [[9.16, 9.4], [31.84, 32.02], 0.4],
    // Its east side
    [[9.38, 9.52], [31.3, 32.02], 0.36],
    [[9.38, 9.52], [31.08, 31.32], 0.24],
    // From the gateway to the white hut, and a low piece on the other side
    [[7.36, 7.42], [30.5, 30.62], 0.5],
    [[8.17, 8.42], [30.5, 30.62], 0.34],
];

const POSTS = [
    [8.5, 30.62, 0.6],
    [9.45, 31.02, 0.6],
] as const;
const WIRES: readonly (readonly [Point, Point])[] = [
    [
        [8.42, 0.76, 31.86],
        [8.5, 0.58, 30.62],
    ],
    [
        [8.88, 0.8, 31.86],
        [9.45, 0.58, 31.02],
    ],
    [
        [8.5, 0.58, 30.62],
        [9.45, 0.58, 31.02],
    ],
];

function addLanterns(put: Put): void {
    for (const [x, z, high] of POSTS) {
        addBox(put, WOOD, [x - 0.018, x + 0.018], [0, high], [z - 0.018, z + 0.018]);
    }
    for (const [from, to] of WIRES) {
        addTimber(put, '#3a3632', from, to, 0.008);
        for (const share of [0.25, 0.5, 0.75]) {
            const [x, y, z] = [0, 1, 2].map((axis) => {
                const [a, b] = [from[axis] ?? 0, to[axis] ?? 0];
                return a + (b - a) * share;
            }) as [number, number, number];
            addBox(put, GOLD, [x - 0.004, x + 0.004], [y - 0.07, y], [z - 0.004, z + 0.004]);
            put(new OctahedronGeometry(0.045).scale(0.8, 1.2, 0.8), GOLD, [x, y - 0.1, z]);
        }
    }
}

const HUT: Span = [6.62, 7.38];
const PLANTER = { x: 8.18, z: 29.78, radius: 0.2 } as const;

export function addStoneCourt(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addGateway(put);
    for (const [across, along, high] of WALLS) addBox(put, STONE, across, [0, high], along);
    // A shut door in a gold frame, between carved posts
    addBox(put, GOLD, [8.55, 8.75], [0, 0.42], [31.8, 31.86]);
    addBox(put, WOOD, [8.58, 8.72], [0, 0.38], [31.785, 31.85]);
    for (const x of [8.42, 8.88])
        addBox(put, WOOD, [x - 0.035, x + 0.035], [0, 0.6], [31.79, 31.86]);
    for (const [x, z] of [
        [9.28, 31.76],
        [8.05, 31.78],
    ] as const)
        addBox(put, WORN, [x - 0.07, x + 0.07], [0, 0.09], [z - 0.06, z + 0.06]);
    addLanterns(put);
    addBox(put, '#e6e4dc', HUT, [0, 0.4], [30.35, 30.98]);
    addBox(put, '#d4d2ca', [6.66, 7.34], [0.4, 0.415], [30.39, 30.94]);
    put(new CylinderGeometry(0.2, 0.22, 0.1, 10), STONE, [PLANTER.x, 0.05, PLANTER.z]);
    put(new CylinderGeometry(0.05, 0.08, 0.24, 8), WORN, [PLANTER.x, 0.2, PLANTER.z]);
    put(new CylinderGeometry(0.11, 0.05, 0.05, 10), GOLD, [PLANTER.x, 0.34, PLANTER.z]);
}

export const courtFootprints = (): readonly Flat[] => [
    ...[-1, 1].map((side) => {
        const x = GATEWAY.x + side * (GATEWAY.half + 0.11);
        return flatOf(rectangle([x - 0.13, x + 0.13], [GATEWAY.z - 0.13, GATEWAY.z + 0.13]));
    }),
    ...WALLS.map(([across, along]) => flatOf(rectangle(across, along))),
    flatOf(rectangle([8.36, 8.94], [31.77, 31.9])),
    flatOf(rectangle([9.2, 9.36], [31.69, 31.9])),
    flatOf(rectangle([7.97, 8.13], [31.71, 31.9])),
    flatOf(rectangle(HUT, [30.35, 30.98])),
    ...POSTS.map(([x, z]) => circle(x, z, 0.03)),
    circle(PLANTER.x, PLANTER.z, PLANTER.radius + 0.03),
];
export const courtRoofs = (): readonly Flat[] => [
    flatOf(rectangle([GATEWAY.x - 0.4, GATEWAY.x + 0.4], [GATEWAY.z - 0.12, GATEWAY.z + 0.12])),
    [8.4, 31.8, 8.45, 30.58, 9.5, 30.98, 8.92, 31.8],
];
