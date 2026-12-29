import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, addPipe, type Span } from './boxes';
import { boxFootprint, type Spot } from './downtown-fronts';
import { WALL } from './architecture';
import { addBlockHouse } from './flat-roofs';
import { circle, points } from './outline';
import type { Pieces, Put } from './pieces';
import { addParasol } from './pool-deck';
import { wedge } from './shapes';
import { addTimber } from './timber';

const [TIMBER, STONE, CAP, ROOF] = ['#5e3529', '#9a8b78', '#c4b596', '#657063'];
const [WATER, DECK, KERB, AMBER] = ['#4db8cc', '#bfa58d', '#d8cbb4', '#e9b45c'];
const [LEAF, PINE] = ['#4a6b36', '#35522f'];

const oval = (x: number, z: number, wide: number, deep: number, turn = 0): readonly Spot[] =>
    Array.from({ length: 18 }, (_, i): Spot => {
        const angle = (i / 18) * Math.PI * 2;
        const [across, along] = [Math.cos(angle) * wide, Math.sin(angle) * deep];
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        return [x + across * cos + along * sin, z - across * sin + along * cos];
    });

// Three swimming pools and their whirlpools, traced from a public aerial photograph.
export const POOLS: readonly (readonly Spot[])[] = [
    oval(-26.3, 16.95, 0.62, 1.06),
    oval(-30.45, 19.8, 0.8, 0.52, 0.45),
    [
        [-28, 20.3],
        [-27.7, 19.75],
        [-27, 19.62],
        [-26.2, 19.8],
        [-25.4, 19.62],
        [-24.85, 19.65],
        [-24.85, 20],
        [-25.55, 20.4],
        [-25.85, 21],
        [-26.5, 21.1],
        [-27.2, 20.75],
        [-27.8, 21.2],
        [-28.2, 20.95],
    ],
    oval(-26.2, 18.98, 0.2, 0.2),
    oval(-32, 20.85, 0.26, 0.26),
];
const DECKING: readonly Spot[] = [
    [-28.3, 15.5],
    [-26.7, 15],
    [-24.5, 15.6],
    [-24.55, 18.7],
    [-24.6, 19.3],
    [-24.6, 20.2],
    [-25.6, 21.4],
    [-28.4, 21.8],
    [-30.4, 21.4],
    [-32.5, 21.4],
    [-32.5, 19.8],
    [-31.4, 18.2],
    [-29.2, 17.6],
    [-28.3, 16.6],
];

// The umbrellas round the pools, by their colour, where the aerial photograph has them.
const PARASOLS: readonly (readonly [colour: string, spots: Flat])[] = [
    [
        '#8e2f33',
        [
            -25.35, 15.5, -27.4, 16.7, -27.45, 17.0, -27.45, 17.4, -27.7, 17.65, -28, 17.8, -28.3,
            17.95, -27.5, 17.85, -27.85, 18.1, -28.05, 18.4, -28.35, 18.55, -28.7, 18.6, -26.7,
            18.25, -26.2, 18.25, -27.6, 19.3, -27.25, 19.35, -26.85, 19.35, -26.65, 19.2, -25.75,
            19.35, -25.4, 19.3, -25.05, 19.35, -28.15, 19.2, -29.15, 19.35, -28.88, 19.35, -28.88,
            19.7, -29.15, 19.85, -28.35, 19.75, -28.35, 20.1, -28.88, 20.1, -29.1, 20.3, -29.6,
            20.45, -29.9, 20.6, -29.6, 20.8, -30.05, 20.9, -30.5, 20.9, -28.9, 20.8, -25.2, 20.6,
            -31.2, 20.9,
        ],
    ],
    ['#e6cf9c', [-25.2, 16.4, -25.12, 16.75, -25.05, 17.1, -25.25, 17.4, -25.3, 16.05]],
    [
        '#2f5fa8',
        [
            -31.1, 18.4, -30.85, 18.2, -30.6, 18.4, -30.35, 18.55, -31.0, 18.7, -30.65, 18.68,
            -30.1, 18.3, -30.05, 18.6,
        ],
    ],
];
// The covered seats behind the pool, which bend round it towards the Craftsman Bar.
const TERRACE: readonly Spot[] = [
    [-25.02, 15.6],
    [-24.4, 15.4],
    [-24.2, 16.4],
    [-24.1, 17.4],
    [-24.72, 17.5],
    [-24.72, 16.7],
    [-24.84, 15.95],
];
const BAR = { x: [-25.3, -24.15], z: [17.8, 18.4] } as const;

function addPools(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBlockHouse(put, { outline: DECKING, high: 0.012, wall: DECK, roof: DECK });
    for (const outline of POOLS) {
        addBlockHouse(put, { outline, high: 0.03, wall: KERB, roof: WATER, rim: KERB });
    }
    for (const [colour, spots] of PARASOLS) {
        points(spots).forEach(({ x, y: z }) => addParasol(put, x, z, colour));
    }
    addBlockHouse(put, {
        outline: TERRACE,
        high: 0.32,
        wall: STONE,
        roof: '#b98c64',
        rim: CAP,
    });
    addBox(put, TIMBER, BAR.x, [0, 0.34], BAR.z, WALL.arcade);
    addBox(put, TIMBER, [-25.37, -24.07], [0.34, 0.37], [17.7, 18.5]);
    put(wedge(0.8, 0.16, 1.3).rotateY(Math.PI / 2), '#6b6a68', [-24.72, 0.37, 18.1]);
    // The slide winds down round a hollow stump
    put(new CylinderGeometry(0.2, 0.27, 0.6, 9), '#6a4a34', [-26.9, 0.3, 21.55]);
    addPipe(
        put,
        '#b4674a',
        [
            [-26.75, 0.55, 21.7],
            [-26.45, 0.42, 21.65],
            [-26.4, 0.28, 21.35],
            [-26.5, 0.12, 21.05],
            [-26.55, 0.04, 20.95],
        ],
        0.06,
        7,
    );
}

function addLantern(put: Put, x: number, z: number, high: number): void {
    addBox(put, STONE, [x - 0.1, x + 0.1], [0, high], [z - 0.1, z + 0.1]);
    addBox(put, CAP, [x - 0.12, x + 0.12], [high, high + 0.02], [z - 0.12, z + 0.12]);
    addBox(put, AMBER, [x - 0.05, x + 0.05], [high + 0.02, high + 0.12], [z - 0.05, z + 0.05]);
    put(new ConeGeometry(0.12, 0.05, 4).rotateY(Math.PI / 4), TIMBER, [x, high + 0.145, z]);
}

// The covered drive in front of the lobby: a broad timber gable on stone piers.
const PORCH = { x: [-38.4, -36.4], z: [13.15, 14.95] } as const;
// The smaller one by the conference centre.
const SIDE_PORCH = { x: [-42.3, -40.72], z: [10.08, 11.3] } as const;
const PIERS = [
    ...[-38.2, -36.7].flatMap((x) => [13.3, 14.8].map((z): Spot => [x, z])),
    ...[-42.12, -40.9].flatMap((x) => [10.24, 11.14].map((z): Spot => [x, z])),
];

function addPorch(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z] of PIERS) {
        addBox(put, STONE, [x - 0.1, x + 0.1], [0, 0.42], [z - 0.1, z + 0.1]);
        addBox(put, TIMBER, [x - 0.05, x + 0.05], [0.42, 0.82], [z - 0.05, z + 0.05]);
    }
    addBox(put, TIMBER, PORCH.x, [0.82, 0.89], PORCH.z);
    put(wedge(1.76, 0.34, 1.96).rotateY(Math.PI / 2), ROOF, [-37.4, 0.89, 14.05]);
    addBox(put, TIMBER, SIDE_PORCH.x, [0.82, 0.88], SIDE_PORCH.z);
    put(wedge(1.54, 0.26, 1.18), ROOF, [-41.51, 0.88, 10.69]);
    // Open rafters reach out on both sides, along the drive
    for (const [from, to] of [
        [11.6, 13.15],
        [14.95, 16.5],
    ] as const) {
        for (const x of [-37.9, -36.9]) {
            const post: Span = [x - 0.03, x + 0.03];
            const end = from < 13 ? from + 0.1 : to - 0.1;
            addBox(put, TIMBER, post, [0, 0.7], [end - 0.03, end + 0.03]);
            addBox(put, TIMBER, post, [0.7, 0.75], [from - 0.05, to + 0.05]);
        }
        for (let i = 0; i < 6; i++) {
            const z = from + 0.12 + i * 0.26;
            addBox(put, TIMBER, [-38.1, -36.7], [0.75, 0.78], [z - 0.02, z + 0.02]);
        }
    }
}

// The hotel's own way into the park: scanners below a pergola, off the trail at Grizzly Peak.
export const PARK_GATE = { x: -20.75, z: 14.45 } as const;

function addParkGate(pieces: Pieces): void {
    const put = pieces.group(PARK_GATE.x, PARK_GATE.z);
    addBox(put, '#a89c8a', [-0.62, 0.62], [0, 0.012], [-0.66, 0.66]);
    for (const z of [-0.52, 0.52]) addLantern(put, 0.42, z, 0.17);
    for (const x of [-0.35, 0.2]) {
        for (const z of [-0.5, 0.5]) {
            addBox(put, TIMBER, [x - 0.025, x + 0.025], [0, 0.4], [z - 0.025, z + 0.025]);
        }
        addBox(put, TIMBER, [x - 0.03, x + 0.03], [0.4, 0.44], [-0.62, 0.62]);
    }
    for (let i = 0; i < 9; i++) {
        const z = -0.56 + i * 0.14;
        addBox(put, TIMBER, [-0.62, 0.34], [0.44, 0.465], [z - 0.015, z + 0.015]);
    }
    for (const z of [-0.3, -0.1, 0.1, 0.3]) {
        addBox(put, '#c9ccca', [-0.4, -0.3], [0, 0.11], [z - 0.02, z + 0.02]);
    }
}

// Shut gates at both ends of the service lane beside Soarin', with planting in front of them.
const LANE_GATES: readonly { readonly x: Span; readonly z: number; readonly out: number }[] = [
    { x: [-15.05, -13.1], z: 4.78, out: -1 },
    { x: [-15.05, -13.75], z: 8.62, out: 1 },
];

function addLane(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#6c6e6c', [-14.7, -13.95], [0, 0.012], [4.84, 8.56]);
    for (const { x, z, out } of LANE_GATES) {
        addBox(put, '#55664c', x, [0, 0.3], [z - 0.025, z + 0.025]);
        for (let at = x[0]; at <= x[1] + 0.01; at += (x[1] - x[0]) / 3) {
            addBox(put, TIMBER, [at - 0.035, at + 0.035], [0, 0.34], [z - 0.05, z + 0.05]);
        }
        for (let i = 0; i < 6; i++) {
            const at = x[0] + 0.15 + (i * (x[1] - x[0] - 0.3)) / 5;
            const shrub = new IcosahedronGeometry(0.17 + (i % 3) * 0.03, 0);
            put(shrub, i % 2 ? LEAF : PINE, [at, 0.1, z + out * 0.2]);
        }
    }
    for (let i = 0; i < 9; i++) {
        put(new IcosahedronGeometry(0.2, 0), i % 2 ? LEAF : PINE, [-14.85, 0.12, 5.2 + i * 0.38]);
    }
}

// Redwoods between the pools and the wings, where the photograph shows tall dark crowns.
const REDWOODS: readonly Spot[] = [
    [-29.1, 14.4],
    [-28.3, 14.5],
    [-25.4, 14.3],
    [-29.3, 16.4],
    [-32.6, 18.2],
    [-32.7, 19.2],
    [-32.4, 22.2],
    [-30.9, 22.2],
    [-29, 22.1],
    [-24.2, 20.6],
    [-20.6, 12.9],
    [-20.4, 15.9],
];

// A rail round the end of the pools nearest the adventure trail.
const POOL_RAIL = [
    [-24.5, 0.12, 20.4],
    [-25.5, 0.12, 21.6],
    [-28.4, 0.12, 22],
] as const;

function addRedwoods(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    REDWOODS.forEach(([x, z], i) => {
        const tall = 1.5 + (i % 3) * 0.28;
        put(new CylinderGeometry(0.04, 0.05, 0.4, 5), '#6a4a34', [x, 0.2, z]);
        put(new ConeGeometry(0.34, tall, 7), PINE, [x, 0.3 + tall / 2, z]);
        put(new ConeGeometry(0.42, tall * 0.55, 7), LEAF, [x, 0.26 + tall * 0.275, z]);
    });
    POOL_RAIL.slice(1).forEach((to, i) => {
        addTimber(put, TIMBER, POOL_RAIL[i] ?? to, to, 0.03, 0.24);
    });
}

// Walks round the pools, to the gardens, and through the hotel's gate.
export const HOTEL_WALKS = [
    {
        line: [
            [-27.15, 15.7],
            [-25.55, 15.6],
            [-25.55, 17.7],
            [-25.7, 18.5],
            [-27.2, 18.5],
            [-27.15, 17],
            [-27.15, 15.7],
        ],
        width: 0.2,
    },
    {
        line: [
            [-27.2, 18.5],
            [-28.5, 19],
            [-28.6, 20.9],
            [-28.6, 21.5],
            [-27.5, 21.45],
        ],
        width: 0.2,
    },
    {
        line: [
            [-28.5, 19],
            [-29.6, 18.8],
            [-31.5, 19],
            [-31.9, 20.1],
        ],
        width: 0.2,
    },
    {
        line: [
            [-19.9, 14.35],
            [-20.35, 14.45],
            [-20.9, 14.45],
        ],
        width: 0.3,
    },
] as const;

export function addGrounds(pieces: Pieces): void {
    addPools(pieces);
    addPorch(pieces);
    addParkGate(pieces);
    addLane(pieces);
    addRedwoods(pieces);
}

export const groundsCovers = (): readonly Flat[] => [
    boxFootprint([PORCH.x[0] - 0.05, PORCH.x[1] + 0.05], [11.5, 16.6]),
    boxFootprint([SIDE_PORCH.x[0] - 0.05, SIDE_PORCH.x[1] + 0.05], SIDE_PORCH.z),
    boxFootprint(
        [PARK_GATE.x - 0.72, PARK_GATE.x + 0.72],
        [PARK_GATE.z - 0.76, PARK_GATE.z + 0.76],
    ),
    // The walk from the gate to the trail
    [-20.1, 14.1, -19.3, 13.95, -19.3, 14.6, -20.1, 14.8],
    boxFootprint([-15.1, -13.05], [4.35, 9]),
    DECKING.flat(),
    [-25.1, 15.4, -24.35, 15.2, -24, 17.4, -24, 18.6, -25.1, 18.6],
    ...POOL_RAIL.slice(1).map((to, i) => {
        const [x, , z] = POOL_RAIL[i] ?? to;
        return [x, z, to[0], to[2], to[0], to[2] - 0.1, x, z - 0.1];
    }),
    circle(-26.6, 21.4, 0.55),
    boxFootprint([BAR.x[0] - 0.1, BAR.x[1] + 0.1], [BAR.z[0] - 0.12, BAR.z[1] + 0.12]),
    ...REDWOODS.map(([x, z]) => circle(x, z, 0.44)),
];

export const groundsFootprints = (): readonly Flat[] => [
    ...POOLS.map((outline) => outline.flat()),
    ...PIERS.map(([x, z]) => circle(x, z, 0.12)),
    ...REDWOODS.map(([x, z]) => circle(x, z, 0.07)),
    circle(-26.9, 21.55, 0.3),
    boxFootprint(BAR.x, BAR.z),
    TERRACE.flat(),
    ...LANE_GATES.map(({ x, z, out }) =>
        boxFootprint(x, out > 0 ? [z - 0.06, z + 0.36] : [z - 0.36, z + 0.06]),
    ),
    ...[-0.52, 0.52].map((z) => circle(PARK_GATE.x + 0.42, PARK_GATE.z + z, 0.13)),
];
