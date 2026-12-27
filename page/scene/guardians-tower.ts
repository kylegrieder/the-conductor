import { CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, addPipe, rectangle, type Span } from './boxes';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';

// Turned as the mapped shaft is, with its front to the plaza in the north-west.
export const TOWER = { x: 19.86, z: 28.56, turn: -2.399, top: 5.5 } as const;
export const SHAFT = { half: 1.42, back: -0.7, front: 1.15, high: 5.03 } as const;

// The dark recess in the front, right of the middle.
export const SLOT = [0.42, 0.84] as const;

const [BRONZE, TAN, PALE, DEEP] = ['#a87858', '#bd9674', '#d0b090', '#4a3a30'];
const [RUST, BLUE, GOLD, SILVER] = ['#874a3c', '#2f4e9a', '#c9a04a', '#8fa3b8'];
const SHADOW = '#2b2522';

interface Hall {
    readonly across: Span;
    readonly along: Span;
    readonly high: number;
    readonly wall: string;
}
// The front mass, its step down to the right, the dark way in, and the back of house.
const HALLS: readonly Hall[] = [
    { across: [-1.6, 1.3], along: [-0.7, 2.3], high: 2.05, wall: BRONZE },
    { across: [1.2, 2.12], along: [-0.1, 2.2], high: 1.62, wall: TAN },
    { across: [-1.1, 1.3], along: [2.25, 3.7], high: 0.62, wall: '#574a42' },
    { across: [-2.62, -1.55], along: [-0.7, 2.2], high: 1.05, wall: BRONZE },
    { across: [-2.18, -1.2], along: [-1.16, -0.65], high: 1.3, wall: TAN },
    { across: [-1.25, 1.06], along: [-1.62, -0.65], high: 1.9, wall: BRONZE },
];
export const PODS = [
    { across: [-2.02, -1.36], up: [3.78, 4.7], along: [-0.35, 0.95] },
    { across: [1.36, 1.92], up: [3.62, 4.42], along: [-0.35, 0.85] },
] as const;

// Upright ribs along a wall that faces the front or the back.
function addRibs(put: Put, [west, east]: Span, up: Span, z: number, count: number): void {
    for (let i = 0; i <= count; i++) {
        const x = west + (i / count) * (east - west);
        const wide = i % 3 ? 0.03 : 0.055;
        const top = up[1] + (i % 3 ? 0 : 0.07);
        addBox(put, i % 2 ? PALE : TAN, [x - wide, x + wide], [up[0], top], [z - 0.05, z + 0.05]);
    }
}

function addHalls(put: Put): void {
    for (const { across, along, high, wall } of HALLS) {
        addBox(put, wall, across, [0, high], along);
        const [w, e, n, s] = [
            across[0] - 0.025,
            across[1] + 0.025,
            along[0] - 0.025,
            along[1] + 0.025,
        ];
        addBox(put, DEEP, [w, e], [high - 0.16, high - 0.1], [n, s]);
        addBox(put, TAN, [w, e], [high - 0.05, high + 0.03], [n, s]);
    }
    addRibs(put, [-1.55, 0.2], [0.55, 1.95], 2.3, 9);
    addRibs(put, [0.62, 1.25], [0.55, 1.95], 2.3, 4);
    addRibs(put, [-2.57, -1.65], [0, 0.95], 2.2, 5);
    addRibs(put, [-1.2, 1], [0, 1.8], -1.62, 10);
    addBox(put, SHADOW, [0.24, 0.58], [0.9, 1.8], [2.28, 2.32]);
    // Ledges and shaded bays down the side that faces the street
    for (const z of [0.2, 0.75, 1.3]) {
        addBox(put, SHADOW, [2.1, 2.14], [0.5, 1.35], [z - 0.13, z + 0.13]);
        addBox(put, PALE, [2.1, 2.16], [0.2, 1.5], [z + 0.2, z + 0.28]);
    }
    addWayIn(put);
    // The glass dome on the lower roof
    put(new CylinderGeometry(0.34, 0.36, 0.1, 14), GOLD, [-0.75, 2.1, 1.78]);
    put(
        new SphereGeometry(0.31, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        SILVER,
        [-0.75, 2.13, 1.78],
    );
}

function addWayIn(put: Put): void {
    addBox(put, '#3c3430', [-1.16, 1.36], [0.52, 0.7], [2.3, 3.78]);
    addBox(put, '#6b5a4e', [-0.8, 1], [0.68, 0.84], [2.3, 3.3]);
    addBox(put, SHADOW, [-0.5, 0.7], [0, 0.42], [3.66, 3.712]);
    for (const x of [-1, -0.6, 0.8, 1.2])
        addBox(put, BRONZE, [x - 0.05, x + 0.05], [0, 0.54], [3.66, 3.76]);
}

// The round turret at the right-hand end, with tall arched panels and a gold cap.
function addTurret(put: Put): void {
    const [x, z] = [1.76, 1.96];
    put(new CylinderGeometry(0.34, 0.36, 1.86, 12), TAN, [x, 0.93, z]);
    put(new SphereGeometry(0.34, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), BRONZE, [x, 1.85, z]);
    put(new CylinderGeometry(0.2, 0.12, 0.09, 10), GOLD, [x, 2.2, z]);
    put(new SphereGeometry(0.12, 8, 5), GOLD, [x, 2.27, z]);
    for (const angle of [-0.75, 0, 0.75]) {
        const at = [x + Math.sin(angle) * 0.34, 1.05, z + Math.cos(angle) * 0.34] as const;
        put(new CylinderGeometry(0.08, 0.08, 1.1, 8), RUST, [...at]);
    }
}

// The painted front between the three lanes of doors, with the tall slot right of the middle.
function addFace(put: Put): void {
    const { front, high } = SHAFT;
    const face: Span = [front - 0.02, front + 0.025];
    // The slot never opens: a dark wall over open landings
    addBox(put, SHADOW, [...SLOT], [2, high - 0.1], [front - 0.02, front + 0.03]);
    for (let y = 2.3; y < 3.4; y += 0.36)
        addBox(
            put,
            '#6d6058',
            [SLOT[0] + 0.03, SLOT[1] - 0.03],
            [y, y + 0.05],
            [front, front + 0.06],
        );
    for (const x of [0.53, 0.63, 0.73])
        addBox(put, '#14100f', [x - 0.012, x + 0.012], [3.9, 4.15], [front, front + 0.034]);
    // Red below and gold above, on either side of the slot
    addBox(put, RUST, [-1.16, 0.34], [2, 3.95], face);
    addBox(put, '#b8743c', [-0.86, 0.34], [3.7, 4.75], [front - 0.02, front + 0.03]);
    addBox(put, RUST, [0.9, 1.36], [2, 3.9], face);
    addBox(put, '#b8743c', [0.98, 1.3], [3.75, 4.8], [front - 0.02, front + 0.03]);
    // The pale badge over the pipes
    put(slopes(0.56, 0.52, 0.06, 0.06), PALE, [-0.36, 3.86, front + 0.05]);
    put(slopes(0.38, 0.34, 0.07, 0.07), RUST, [-0.36, 3.91, front + 0.06]);
    put(new SphereGeometry(0.055, 8, 6), PALE, [-0.36, 4.12, front + 0.1]);
    addBox(put, PALE, [-0.375, -0.345], [3.93, 4.1], [front + 0.08, front + 0.13]);
}

function addShaft(put: Put): void {
    const { half, back, front, high } = SHAFT;
    addBox(put, BRONZE, [-half, half], [0, high], [back, front]);
    // Piers of uneven width and height that break up every edge
    for (const [x, wide, top] of [
        [-1.32, 0.1, 5.13],
        [-0.68, 0.05, 5.1],
        [-0.17, 0.05, 5.15],
        [0.33, 0.08, 5.17],
        [0.93, 0.08, 5.19],
        [1.17, 0.05, 5.08],
        [1.36, 0.07, 5.14],
    ] as const) {
        addBox(put, TAN, [x - wide, x + wide], [1.9, top], [front - 0.05, front + 0.09]);
        addBox(put, TAN, [x - wide, x + wide], [1.3, top], [back - 0.08, back + 0.05]);
    }
    addFace(put);
    for (const [low, tall] of [
        [2.1, 0.8],
        [3.1, 0.7],
        [4, 0.7],
    ] as const) {
        for (const x of [-1, -0.42, 0.08, 0.63])
            addBox(put, RUST, [x - 0.16, x + 0.16], [low, low + tall], [back - 0.03, back]);
        for (const z of [-0.4, 0.2, 0.8])
            addBox(put, RUST, [-half - 0.03, half + 0.03], [low, low + tall], [z - 0.15, z + 0.15]);
    }
    for (const z of [-0.66, -0.1, 0.5, 1.1])
        addBox(put, TAN, [-half - 0.07, half + 0.07], [1.6, 5], [z - 0.06, z + 0.06]);
}

// Boxes that hang out from both sides near the top, over a stack of balconies.
function addPods(put: Put): void {
    for (const { across, up, along } of PODS) {
        const [low, high] = up;
        addBox(put, BRONZE, across, up, along);
        const [w, e] = [across[0] - 0.03, across[1] + 0.03];
        for (const y of [low, high - 0.03])
            addBox(put, PALE, [w, e], [y - 0.03, y + 0.05], [along[0] - 0.03, along[1] + 0.03]);
        for (const z of [along[0] + 0.25, along[1] - 0.25])
            addBox(
                put,
                SHADOW,
                [w + 0.015, e - 0.015],
                [low + 0.2, high - 0.2],
                [z - 0.1, z + 0.1],
            );
        const middle = (across[0] + across[1]) / 2;
        const dark: Span = [along[1] - 0.02, along[1] + 0.015];
        addBox(put, SHADOW, [middle - 0.13, middle + 0.13], [low + 0.2, high - 0.2], dark);
        addBox(put, DEEP, [across[0] + 0.12, across[1] - 0.12], [low - 0.15, low], [0, 0.6]);
    }
    for (const y of [2.12, 2.48, 2.84, 3.2]) {
        addBox(put, DEEP, [-1.8, -1.36], [y, y + 0.05], [-0.1, 1.05]);
        addBox(put, PALE, [-1.82, -1.77], [y - 0.015, y + 0.17], [-0.1, 1.05]);
        addBox(put, PALE, [-1.82, -1.4], [y - 0.015, y + 0.17], [1.01, 1.06]);
    }
}

function addPipes(put: Put): void {
    const { front } = SHAFT;
    for (const [x, z, foot, top, radius, colour] of [
        [-1.52, front + 0.12, 1.9, 4.86, 0.075, BLUE],
        [-1.36, front + 0.16, 1.9, 5, 0.06, BLUE],
        [-1.2, front + 0.13, 1.9, 4.7, 0.035, SILVER],
        [-0.58, front + 0.14, 1.9, 4.3, 0.035, BLUE],
        [-0.24, front + 0.14, 1.9, 3.6, 0.04, GOLD],
        [0.38, front + 0.15, 1.9, 5.05, 0.04, GOLD],
        [0.84, front + 0.12, 1.9, 4, 0.05, BLUE],
        [1.1, front + 0.1, 3.5, 4.9, 0.035, GOLD],
        [1.4, front + 0.12, 1.9, 4.8, 0.035, GOLD],
        [-1.56, 2.36, 0, 2.02, 0.06, BLUE],
        [-0.42, 2.37, 0.6, 2.2, 0.05, GOLD],
        [-1.1, -0.8, 1.2, 4.9, 0.06, BLUE],
        [0.9, -0.8, 1.8, 5, 0.05, GOLD],
        [1.16, -0.78, 0, 4.7, 0.06, BLUE],
    ] as const) {
        const line = [
            [x, foot, z],
            [x, top, z],
        ] as const;
        addPipe(put, colour, line, radius);
        for (let y = foot + 0.5; y < top; y += 0.85)
            addBox(
                put,
                PALE,
                [x - radius - 0.02, x + radius + 0.02],
                [y, y + 0.05],
                [z - 0.14, z + radius + 0.02],
            );
    }
    // Elbows that cross the front, as the ducts over the entrance do
    addPipe(
        put,
        GOLD,
        [
            [-1.05, 4.4, front + 0.1],
            [-0.42, 3.55, front + 0.12],
            [-0.42, 1.95, front + 0.12],
        ],
        0.065,
    );
    addPipe(
        put,
        GOLD,
        [
            [0.42, 2, 1.7],
            [0.42, 2.25, 1.7],
            [0.95, 2.25, 1.7],
            [0.95, 2, 1.7],
        ],
        0.06,
    );
}

const SPIKES = [
    [-1.3, 1.05, 0.38],
    [-1.02, 0.9, 0.3],
    [-0.86, 1.08, TOWER.top - SHAFT.high],
    [-0.5, 1.02, 0.22],
    [0.33, 1.05, 0.34],
    [0.95, 1.08, 0.42],
    [1.12, 0.85, 0.4],
    [1.34, 1.05, 0.28],
    [-1.3, -0.6, 0.34],
    [-0.5, -0.6, 0.4],
    [0.4, -0.6, 0.26],
    [1.3, -0.6, 0.36],
] as const;

// A flat roof behind a toothed edge, with masts of uneven height.
function addCrown(put: Put): void {
    const { half, back, front, high } = SHAFT;
    for (let i = 0; i < 16; i++) {
        const x = -half + 0.06 + (i / 15) * (half * 2 - 0.12);
        for (const z of [back, front])
            addBox(
                put,
                PALE,
                [x - 0.045, x + 0.045],
                [high - 0.1, high + 0.07],
                [z - 0.04, z + 0.04],
            );
    }
    for (const [x, z, tall] of SPIKES) {
        put(new CylinderGeometry(0.012, 0.035, tall, 5), GOLD, [x, high + tall / 2, z]);
        put(new CylinderGeometry(0.05, 0.05, 0.03, 6), DEEP, [x, high + tall * 0.55, z]);
    }
    for (const [w, e, y] of [
        [-1, -0.2, 0.1],
        [0.35, 1.05, 0.13],
    ] as const)
        addBox(put, DEEP, [w, e], [high - 0.01, high + y], [-0.3, 0.6]);
    for (const { across, up, along } of PODS) {
        const x = (across[0] + across[1]) / 2;
        put(new CylinderGeometry(0.012, 0.03, 0.34, 5), GOLD, [x, up[1] + 0.16, along[1] - 0.2]);
    }
}

// The campus's ride tower: 55 metres of weathered bronze, heaviest near the top.
export function addGuardiansTower(pieces: Pieces): void {
    const put = pieces.group(TOWER.x, TOWER.z, 1, { turn: TOWER.turn });
    addHalls(put);
    addTurret(put);
    addShaft(put);
    addPods(put);
    addPipes(put);
    addCrown(put);
}

const spot = (across: Span, along: Span): Flat => placed(TOWER, rectangle(across, along));

export const guardiansTowerFootprints = (): readonly Flat[] => [
    ...HALLS.map(({ across, along }) => spot(across, along)),
    spot([1.4, 2.12], [1.6, 2.32]),
];
export const guardiansTowerRoofs = (): readonly Flat[] => [
    spot([-1.18, 1.38], [2.25, 3.8]),
    spot([-2.06, 1.96], [-1.1, 1.55]),
];
