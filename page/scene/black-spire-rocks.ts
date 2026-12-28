import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { addBlock, addBoulder, addMass, rockStack, type RockPaint } from './rock-shapes';

type Spot = readonly [x: number, z: number];
interface Rock {
    readonly at: Spot;
    readonly size: readonly [wide: number, deep: number];
    readonly top: number;
    // Whether it is cut more simply, because guests only see it from afar.
    readonly plain?: true;
}
interface Pinnacle {
    readonly at: Spot;
    readonly radius: number;
    readonly top: number;
    // The share of its height at which a ledge runs round it.
    readonly collar?: number;
}

const SPIRE: RockPaint = {
    side: '#97938b',
    ledge: '#b0aba1',
    shade: '#6d6964',
    streaks: ['#97938b', '#827f7a', '#a39e94', '#8a9490', '#86808a', '#a69c8a'],
};
export const CLIFF: RockPaint = {
    side: '#9a8873',
    ledge: '#b3a48d',
    shade: '#6b5b4b',
    streaks: ['#9a8873', '#8a7966', '#a69680', '#93897c', '#9c8468'],
};
export const RUIN: RockPaint = { side: '#a89a82', ledge: '#bcae95', shade: '#7c705d' };

// Read off an aerial photograph; the pinnacles stand behind the Millennium Falcon.
export const PINNACLES: readonly Pinnacle[] = [
    { at: [-21.75, -68.1], radius: 0.96, top: 4.4 },
    { at: [-19.25, -67.6], radius: 0.66, top: 3.75, collar: 0.62 },
    { at: [-24.1, -67.6], radius: 0.36, top: 2.7 },
    { at: [-23.05, -68.35], radius: 0.34, top: 3 },
    { at: [-20.45, -68.55], radius: 0.36, top: 2.95 },
    { at: [-18.1, -67.75], radius: 0.4, top: 3.1 },
    { at: [-17, -67.35], radius: 0.34, top: 2.55 },
];
// The cliff that wraps the ship's berth, on the edge of the ride building behind it.
export const FALCON_CLIFF: readonly Rock[] = [
    { at: [-23.6, -65.75], size: [1.1, 1.2], top: 1.35 },
    { at: [-23.6, -66.75], size: [1.6, 1.6], top: 1.6 },
    { at: [-24.3, -67.45], size: [1.4, 1.3], top: 1.3, plain: true },
    { at: [-22.75, -67.5], size: [1.7, 1.5], top: 1.95 },
    { at: [-23.2, -68.35], size: [1.7, 1.3], top: 1.5, plain: true },
    { at: [-21.7, -67.95], size: [1.9, 1.5], top: 2 },
    { at: [-20.7, -68.45], size: [1.9, 1.4], top: 1.65, plain: true },
    { at: [-20.55, -67.85], size: [1.6, 1.4], top: 1.8 },
    { at: [-19.55, -67.3], size: [1.6, 1.3], top: 2.05 },
    { at: [-19.1, -68], size: [1.8, 1.3], top: 1.55, plain: true },
    { at: [-18.55, -66.85], size: [1.6, 1.4], top: 1.7 },
    { at: [-17.75, -67.45], size: [1.7, 1.4], top: 1.75 },
    { at: [-16.7, -67.1], size: [1.5, 1.2], top: 1.4 },
];
// The rock face that drops straight into the berth beside the hangar's wall.
const FACE: readonly Spot[] = [
    [-20.95, -67.08],
    [-20.45, -66.82],
    [-19.8, -66.4],
    [-19.05, -65.96],
    [-18.55, -65.98],
    [-18.3, -66.5],
    [-19, -67.3],
    [-20.2, -67.9],
    [-21, -67.7],
];
// The shelves that join the cliff's crags together above the building's roof.
const SHELVES: readonly (readonly Spot[])[] = [
    [
        [-22.55, -65.3],
        [-22.5, -66.15],
        [-22.05, -66.85],
        [-21.5, -67.15],
        [-20.9, -67.3],
        [-20.8, -68.9],
        [-22.6, -69.1],
        [-24.4, -68.2],
        [-24.6, -66.6],
        [-23.9, -65.3],
    ],
    [
        [-20.9, -67.3],
        [-19.4, -66.5],
        [-18.4, -66],
        [-16.6, -66.5],
        [-16.1, -67.2],
        [-17.6, -68.3],
        [-19.6, -68.9],
        [-21, -69],
    ],
];
// Lower rock along the south side of Rise of the Resistance, and round its queue.
const RISE_ROCKS: readonly Rock[] = [
    { at: [-39.4, -57.75], size: [1.7, 1.4], top: 1.7 },
    { at: [-40.65, -56.9], size: [1.6, 1.4], top: 1.45 },
    { at: [-41.2, -55.7], size: [1.4, 1.5], top: 1.5 },
    { at: [-41.4, -54.5], size: [1.1, 1.4], top: 1.15 },
    { at: [-41.5, -53.2], size: [1.1, 1.5], top: 1.3 },
    { at: [-41.05, -52.3], size: [1.2, 0.9], top: 0.95 },
    { at: [-41.35, -51], size: [0.7, 0.9], top: 0.7 },
    { at: [-38.3, -57.3], size: [1.5, 1.2], top: 1.9 },
    { at: [-37.2, -57.65], size: [1.6, 1.2], top: 1.7 },
    { at: [-36.1, -58.3], size: [1.5, 1.2], top: 2.05 },
    { at: [-35, -59], size: [1.5, 1.1], top: 1.7 },
    { at: [-33.8, -58.85], size: [1.6, 1], top: 1.95 },
    { at: [-32.5, -59.2], size: [1.7, 1.1], top: 1.7 },
    { at: [-31.2, -59.8], size: [1.7, 1.2], top: 2.15 },
    { at: [-30, -60.5], size: [1.5, 1.2], top: 1.75 },
    { at: [-28.9, -61.2], size: [1.4, 1.1], top: 1.55 },
    // In front of the low white building
    { at: [-33.15, -56.65], size: [0.9, 0.9], top: 1.05 },
    { at: [-32.95, -56.25], size: [1, 0.62], top: 0.85 },
    { at: [-32.1, -56.75], size: [1.1, 0.62], top: 1.1 },
    { at: [-31.2, -57.25], size: [1, 0.62], top: 1.05 },
    { at: [-30.45, -57.75], size: [0.8, 0.62], top: 1 },
];
// The mouth of the cave that the queue walks into, under a fall of water.
export const CAVE = { x: -40.02, z: -55.12, turn: 0.42 } as const;

const CRAG = [
    [0, 1.12],
    [0.27, 1.02],
    [0.31, 0.9],
    [0.56, 0.86],
    [0.6, 0.97],
    [0.72, 0.88],
    [0.76, 0.66],
    [0.93, 0.58],
    [1, 0.36],
] as const;

// A lump of cliff with ledges and overhangs, grown together from two or three stacks.
function addCrag(put: Put, { at: [x, z], size: [wide, deep], top, plain }: Rock): void {
    const seed = x * 6.3 + z * 4.9;
    const lobes = [
        [0, 1, 1],
        [0.62, 0.62, 0.74],
        [0.66, 0.56, 0.52],
    ];
    const [profile, sides] = plain ? [CRAG.filter((_, i) => i !== 2 && i !== 5), 8] : [CRAG, 9];
    lobes.slice(0, plain ? 2 : 3).forEach(([out = 0, size = 1, share = 1], i) => {
        const layers = profile.map(([up, reach]) => ({ y: up * top * share, radius: reach }));
        const paint = i === 1 ? { ...CLIFF, side: '#8f8069' } : CLIFF;
        const stack = rockStack(layers, { sides, seed: seed + i, rough: 0.42, paint });
        const angle = seed + i * 2.6;
        const spot = [
            x + (Math.sin(angle) * out * wide) / 2,
            z + (Math.cos(angle) * out * deep) / 2,
        ];
        const [px = x, pz = z] = spot;
        put(stack.scale((wide * size) / 2, 1, (deep * size) / 2), 'painted', [px, 0, pz]);
    });
}

// A fluted tower of grey rock with smaller ones grown into its sides.
function addPinnacle(put: Put, { at: [x, z], radius, top, collar }: Pinnacle): void {
    const stack = (width: number, tall: number, seed: number) => {
        const steps = [
            [0, 1.1],
            [0.2, 0.92],
            [0.23, 0.82],
            [0.44, 0.76],
            [0.47, 0.66],
            [0.7, 0.58],
            [0.73, 0.47],
            [0.9, 0.38],
            [0.93, 0.27],
            [1, 0.17],
        ].map(([share = 0, reach = 1]) => ({ y: share * tall, radius: reach * width }));
        const ledge = collar
            ? [
                  { y: (collar - 0.02) * tall, radius: width * 0.6 },
                  { y: collar * tall, radius: width * 0.82 },
                  { y: (collar + 0.025) * tall, radius: width * 0.74 },
              ]
            : [];
        const layers = [...steps, ...ledge].sort((a, b) => a.y - b.y);
        return rockStack(layers, { sides: 9, seed, rough: 0.46, paint: SPIRE });
    };
    const seed = x * 5.1 + z * 2.3;
    put(stack(radius, top, seed), 'painted', [x, 0, z], undefined, WALL.icy);
    [0.8, 0.66, 0.54].forEach((share, i) => {
        const angle = seed + i * 2.2;
        const out = radius * (0.5 + i * 0.12);
        const spot = [x + Math.sin(angle) * out, 0, z + Math.cos(angle) * out] as const;
        put(stack(radius * 0.55, top * share, seed + i + 1), 'painted', spot, undefined, WALL.icy);
    });
}

function addCaves(pieces: Pieces): void {
    const put = pieces.group(CAVE.x, CAVE.z, 1, { turn: CAVE.turn });
    put(new CylinderGeometry(0.3, 0.3, 0.3, 10).rotateX(Math.PI / 2), '#17130f', [0, 0.34, -0.1]);
    put(new BoxGeometry(0.6, 0.36, 0.3), '#17130f', [0, 0.17, -0.1]);
    for (const side of [-0.44, 0.44]) addBlock(put, [side, -0.06], [0.26, 0.36], [0, 0.72], RUIN);
    addBlock(put, [0, -0.08], [1.1, 0.4], [0.62, 0.95], RUIN);
    put(new BoxGeometry(0.2, 0.72, 0.02), '#a9d3dc', [0.33, 0.4, 0.15]);
    // The dark hollow under the overhang behind the ship
    const hollow = pieces.group(-19.72, -66.42, 1, { turn: -0.58 });
    hollow(new CylinderGeometry(0.34, 0.34, 0.1, 10).rotateX(Math.PI / 2), '#1d1712', [0, 0.3, 0]);
    addBlock(hollow, [0, -0.02], [1, 0.34], [0.6, 0.88], CLIFF);
}

export function addBlackSpireRocks(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    PINNACLES.forEach((pinnacle) => addPinnacle(put, pinnacle));
    FALCON_CLIFF.forEach((rock) => addCrag(put, rock));
    RISE_ROCKS.forEach((rock) => addCrag(put, { ...rock, plain: true }));
    SHELVES.forEach((shelf) => addMass(put, shelf, 1.3, CLIFF));
    addMass(put, FACE, 1.22, CLIFF);
    addCaves(pieces);
    for (const [x, z, size] of BOULDERS) addBoulder(put, [x, z], size, CLIFF);
}

const BOULDERS = [
    [-40.05, -52.75, 0.22],
    [-34.55, -56.9, 0.26],
    [-29.9, -57.55, 0.18],
] as const;

export const blackSpireRockFootprints = (): readonly Flat[] => [
    ...[...FALCON_CLIFF, ...RISE_ROCKS].map(({ at: [x, z], size: [wide, deep] }) =>
        circle(x, z, Math.max(wide, deep) * 0.5),
    ),
    ...[FACE, ...SHELVES].map((outline) => outline.flat()),
    ...BOULDERS.map(([x, z, size]) => circle(x, z, size)),
    circle(CAVE.x - 0.1, CAVE.z - 0.25, 0.4),
];
