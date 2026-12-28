import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { addBlock, addBoulder, rockStack, type RockPaint } from './rock-shapes';
import { addSurveyedRock, rockStrips } from './surveyed-rock';

type Spot = readonly [x: number, z: number];
interface Pinnacle {
    readonly at: Spot;
    readonly radius: number;
    readonly top: number;
    // The share of its height at which a ledge runs round it.
    readonly collar?: number;
}

const SPIRE: RockPaint = {
    side: '#737a83',
    ledge: '#8f949a',
    shade: '#4a4f58',
    streaks: ['#737a83', '#626973', '#838a92', '#6c7a84', '#5a606b', '#8a8a86'],
};
export const CLIFF: RockPaint = {
    side: '#7d6c5a',
    ledge: '#93846f',
    shade: '#54493d',
    streaks: ['#7d6c5a', '#6e6153', '#8a7863', '#747069', '#806b55'],
};
export const RUIN: RockPaint = { side: '#a89a82', ledge: '#bcae95', shade: '#7c705d' };

// Where the survey from the air found the tips, the tallest of them behind the Millennium Falcon.
export const PINNACLES: readonly Pinnacle[] = [
    { at: [-19.85, -67], radius: 1.02, top: 4.8, collar: 0.6 },
    { at: [-19.15, -67.6], radius: 0.7, top: 4.15 },
    { at: [-18.7, -65.98], radius: 0.62, top: 3.75, collar: 0.62 },
    { at: [-24.05, -67.5], radius: 0.5, top: 3.65 },
    { at: [-20.65, -68.15], radius: 0.6, top: 3.45 },
    { at: [-17.7, -66.5], radius: 0.55, top: 3.3 },
    { at: [-24.8, -63.55], radius: 0.55, top: 3.2 },
    { at: [-22.75, -68.72], radius: 0.5, top: 3.15 },
    { at: [-16.8, -67.95], radius: 0.45, top: 2.75 },
    // On the roof and the walls of Rise of the Resistance
    { at: [-27.85, -64.72], radius: 0.6, top: 4.1 },
    { at: [-31.33, -59.2], radius: 0.55, top: 3.75 },
    { at: [-32.15, -62.85], radius: 0.55, top: 3.6 },
    { at: [-29.9, -63.45], radius: 0.55, top: 3.65 },
    { at: [-29.95, -60.6], radius: 0.5, top: 3.3 },
    { at: [-36.05, -59.12], radius: 0.5, top: 3.2 },
    { at: [-32.65, -60.15], radius: 0.45, top: 3.1 },
];
// The mouth of the cave that the queue walks into, under a fall of water.
export const CAVE = { x: -40.02, z: -55.12, turn: 0.42 } as const;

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
    addSurveyedRock(put, CLIFF, SPIRE, 2.75);
    for (const { at, size } of ROOF_BLOCKS) {
        put(new BoxGeometry(size[0], 3.05, size[1]), '#dcd8cd', [at[0], 1.525, at[1]], (block) => {
            block.rotation.y = 0.54;
        });
    }
    addCaves(pieces);
    for (const [x, z, size] of BOULDERS) addBoulder(put, [x, z], size, CLIFF);
}

// The two white blocks that stand up through the roof of Rise of the Resistance.
const ROOF_BLOCKS = [
    { at: [-30.6, -63.7], size: [1, 0.85] },
    { at: [-30.7, -61.85], size: [1.15, 1.1] },
] as const;

const BOULDERS = [
    [-40.05, -52.75, 0.22],
    [-34.55, -56.9, 0.26],
    [-29.9, -57.55, 0.18],
] as const;

// How far the foot of a cliff can stand out from the heights above it.
const ROUND = 0.31;

export const blackSpireRockFootprints = (): readonly Flat[] => [
    ...rockStrips().map(([x, z, width]) => [
        ...[x - ROUND, z - ROUND, x + width + ROUND, z - ROUND],
        ...[x + width + ROUND, z + ROUND, x - ROUND, z + ROUND],
    ]),
    ...BOULDERS.map(([x, z, size]) => circle(x, z, size)),
    circle(CAVE.x - 0.1, CAVE.z - 0.25, 0.4),
];
