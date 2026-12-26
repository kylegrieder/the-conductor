import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import type { Put } from './pieces';
import { addBlock, addButte, addHoodoo, addMass, type RockPaint } from './rock-shapes';

type Pillar = readonly [x: number, z: number, radius: number, top: number];

// The tall spire with its ring of thinner fingers, then the cluster on its north shoulder.
const SPIRE: readonly Pillar[] = [
    [-12.42, -46.2, 0.46, 3.45],
    [-12.4, -46.3, 0.5, 2.2],
    [-12.5, -45.95, 0.44, 1.75],
    [-12.2, -46.42, 0.24, 2.75],
    [-12.66, -46.02, 0.24, 2.6],
    [-12.55, -46.52, 0.22, 2.35],
    [-12.28, -45.86, 0.22, 2.15],
    [-12.74, -46.36, 0.2, 2],
    [-12.62, -45.7, 0.2, 1.7],
    [-12.24, -46.78, 0.2, 1.85],
    [-12.62, -46.9, 0.2, 1.75],
    [-12.42, -45.5, 0.18, 1.35],
];
const SHOULDER: readonly Pillar[] = [
    [-12.35, -47.35, 0.34, 2.1],
    [-12.4, -47.6, 0.42, 1.3],
    [-12.55, -47.65, 0.2, 1.75],
    [-12.2, -47.75, 0.2, 1.6],
    [-12.15, -47.1, 0.16, 1.5],
    [-12.4, -48.02, 0.18, 1.45],
];
// The lower clusters to the south-east and north, and the knob inside the helix.
const OUTLIERS: readonly Pillar[] = [
    [-10.55, -46.55, 0.34, 1.85],
    [-10.54, -46.8, 0.3, 1.2],
    [-10.6, -47.05, 0.26, 1.55],
    [-10.5, -46.05, 0.22, 1.4],
    [-10.62, -47.5, 0.2, 1.1],
    [-10.85, -45.45, 0.2, 1.2],
    [-10.55, -48.35, 0.24, 1.1],
    [-10.7, -43.85, 0.26, 0.6],
    [-10.85, -43.68, 0.16, 0.42],
    [-8.42, -47.5, 0.22, 0.75],
    [-8.4, -48.05, 0.2, 0.6],
    [-9.25, -47.6, 0.16, 0.95],
];

type Spot = readonly [x: number, z: number];
type Block = readonly [x: number, z: number, wide: number, deep: number, top: number];

// Long flat-topped rocks, each with the blocks that rise out of it.
interface Massif {
    readonly outline: readonly Spot[];
    readonly top: number;
    readonly blocks: readonly Block[];
}

const MASSIFS: readonly Massif[] = [
    // The wall of bones over the creek, west and east
    {
        outline: [
            [-13.62, -41.98],
            [-13.5, -41.55],
            [-12.9, -41.6],
            [-12.2, -41.72],
            [-12.2, -41.98],
        ],
        top: 0.72,
        blocks: [
            [-13.28, -41.78, 0.46, 0.36, 0.9],
            [-12.88, -41.79, 0.44, 0.34, 1.04],
            [-12.45, -41.83, 0.5, 0.3, 0.88],
        ],
    },
    {
        outline: [
            [-12.28, -41.7],
            [-11.8, -41.86],
            [-11.36, -42.05],
            [-11.3, -42.72],
            [-12.16, -42.98],
            [-12.26, -42.4],
        ],
        top: 0.64,
        blocks: [
            [-11.98, -42.04, 0.5, 0.44, 0.92],
            [-11.6, -42.3, 0.44, 0.5, 0.76],
            [-11.98, -42.62, 0.46, 0.54, 0.86],
        ],
    },
    // Over the high track's tunnel, stepping up to the spire
    {
        outline: [
            [-13.85, -44.4],
            [-12.74, -44.32],
            [-12.6, -45.2],
            [-12.56, -46.55],
            [-13.4, -46.6],
            [-13.95, -46.3],
            [-13.92, -45.2],
        ],
        top: 1.12,
        blocks: [
            [-13.1, -44.75, 0.62, 0.66, 1.3],
            [-13.5, -45.25, 0.6, 0.7, 1.24],
            [-12.96, -45.45, 0.62, 0.8, 1.56],
            [-13.45, -46, 0.66, 0.7, 1.46],
            [-12.98, -46.15, 0.62, 0.7, 1.86],
        ],
    },
    // The middle of the loop at the front
    {
        outline: [
            [-13.95, -42.8],
            [-13.3, -42.42],
            [-13.28, -44.1],
            [-13.92, -44.25],
        ],
        top: 0.7,
        blocks: [
            [-13.6, -43.75, 0.52, 0.6, 0.98],
            [-13.56, -43.15, 0.46, 0.6, 0.84],
        ],
    },
    // The broken wall on the west side
    {
        outline: [
            [-15.3, -42.45],
            [-14.72, -42.4],
            [-14.7, -43.05],
            [-15.06, -43.75],
            [-15.38, -43.9],
            [-15.4, -43.2],
        ],
        top: 0.56,
        blocks: [
            [-15.02, -42.75, 0.5, 0.5, 0.84],
            [-15.18, -43.3, 0.4, 0.5, 0.7],
        ],
    },
    {
        outline: [
            [-14.82, -44.4],
            [-14.38, -44.3],
            [-13.98, -44.9],
            [-13.95, -46.28],
            [-14.7, -46.22],
            [-15.02, -45.8],
            [-15.06, -45.2],
        ],
        top: 0.74,
        blocks: [
            [-14.58, -44.75, 0.46, 0.5, 0.94],
            [-14.66, -45.5, 0.6, 0.6, 0.98],
            [-14.24, -45.85, 0.5, 0.6, 0.88],
        ],
    },
    // The north side, below the highest curve
    {
        outline: [
            [-13.75, -47.35],
            [-13.08, -47.3],
            [-13.04, -48.2],
            [-12.62, -48.2],
            [-12.6, -47.75],
            [-12.05, -47.75],
            [-11.95, -49.1],
            [-11.98, -50.3],
            [-12.42, -50.35],
            [-12.7, -50.05],
            [-13.5, -49.5],
            [-13.8, -48.4],
        ],
        top: 0.68,
        blocks: [
            [-13.42, -47.75, 0.56, 0.7, 1],
            [-13.3, -48.75, 0.7, 0.8, 0.86],
            [-12.45, -49.5, 0.72, 0.66, 0.84],
        ],
    },
];
// Smaller rocks that stand alone.
const BUTTES: readonly Block[] = [
    [-12.46, -46.38, 0.84, 2.1, 1.15],
    [-12.42, -47.05, 0.42, 0.44, 1.05],
    [-12.42, -45.64, 0.42, 0.44, 1.1],
    [-10.5, -46.88, 0.36, 1.2, 0.62],
    [-12.2, -44.6, 0.24, 0.9, 0.95],
    // Over the way in to the mountain
    [-13.66, -41.74, 0.4, 0.26, 0.95],
    [-14.28, -40.62, 0.5, 0.32, 0.42],
    // Ledges on the east side
    [-8.95, -45.55, 0.3, 0.7, 0.5],
    [-9.85, -42.65, 0.5, 0.4, 0.55],
];

// The low ledge that holds back the railroad's bank north of the mountain.
const LEDGE: readonly Massif[] = [
    {
        outline: [
            [-15.1, -50.42],
            [-14.35, -50.42],
            [-14.05, -50.82],
            [-14.3, -51.02],
        ],
        top: 0.3,
        blocks: [[-14.5, -50.62, 0.4, 0.22, 0.4]],
    },
    {
        outline: [
            [-14, -50.9],
            [-13.2, -51.25],
            [-12.45, -51.92],
            [-12.7, -52.05],
            [-13.75, -51.25],
        ],
        top: 0.26,
        blocks: [[-13.1, -51.45, 0.3, 0.2, 0.38]],
    },
    {
        outline: [
            [-12.3, -52],
            [-11.9, -52.15],
            [-10.8, -53],
            [-11, -53.2],
            [-11.6, -52.75],
        ],
        top: 0.28,
        blocks: [[-11.7, -52.45, 0.3, 0.24, 0.42]],
    },
];
const LEDGE_PAINT = { side: '#c9a890', ledge: '#d9c0a6', shade: '#94735e' } as const;

function addMassifs(put: Put, massifs: readonly Massif[], paint?: RockPaint): void {
    for (const { outline, top, blocks } of massifs) {
        addMass(put, outline, top, paint);
        // They start inside the mass, because its top is worn uneven
        for (const [x, z, wide, deep, high] of blocks) {
            addBlock(put, [x, z], [wide, deep], [top * 0.8, high], paint);
        }
    }
}

export function addThunderRocks(put: Put): void {
    for (const [x, z, radius, top] of [...SPIRE, ...SHOULDER, ...OUTLIERS]) {
        addHoodoo(put, [x, z], radius, [0, top]);
    }
    addMassifs(put, MASSIFS);
    addMassifs(put, LEDGE, LEDGE_PAINT);
    for (const [x, z, wide, deep, top] of BUTTES) addButte(put, [x, z], [wide, deep], [0, top]);
}

export const thunderRockFootprints = (): readonly Flat[] => [
    ...[...SPIRE, ...SHOULDER, ...OUTLIERS].map(([x, z, radius]) => circle(x, z, radius)),
    ...[...MASSIFS, ...LEDGE].map(({ outline }) => outline.flat()),
    ...BUTTES.map(([x, z, wide, deep]) =>
        placed({ x, z, turn: 0 }, [
            [-wide / 2, -deep / 2],
            [wide / 2, -deep / 2],
            [wide / 2, deep / 2],
            [-wide / 2, deep / 2],
        ]),
    ),
];
