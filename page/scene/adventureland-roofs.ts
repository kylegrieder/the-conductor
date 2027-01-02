import { ConeGeometry, CylinderGeometry } from 'three';

import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { addBlockHouse } from './flat-roofs';
import type { Pieces } from './pieces';
import { prow, slopes, wedge } from './shapes';

const [SHINGLE, TIN, RUST, TILE, THATCH] = ['#63666b', '#a3b4b8', '#8e4a38', '#7b463f', '#9a8463'];
const [WHITE, STUCCO] = ['#dedbd2', '#dcc9a4'];

interface Gable {
    readonly at: readonly [x: number, z: number];
    readonly size: readonly [long: number, high: number, wide: number];
    readonly turn: number;
    readonly base: number;
    readonly colour: string;
    readonly hipped?: true;
}

// Each roof of the two blocks, whose ridges run along their length.
const ROOFS: readonly Gable[] = [
    // The Bazaar: gray shingles at the back, tin and red tiles towards the street
    { at: [-9.35, -29.12], size: [3, 0.26, 0.56], turn: 0.2, base: 0.72, colour: SHINGLE },
    { at: [-10.1, -28.6], size: [1.5, 0.16, 0.5], turn: 0.2, base: 0.62, colour: TIN },
    { at: [-8.85, -28.68], size: [1.2, 0.17, 0.5], turn: 0.2, base: 0.58, colour: '#b4532f' },
    { at: [-9.6, -27.98], size: [0.5, 0.1, 0.5], turn: 0.25, base: 0.42, colour: TIN },
    // River Belle Terrace: dark red hips round a white court
    {
        at: [-14, -27.75],
        size: [1.3, 0.24, 0.56],
        turn: 0.8,
        base: 0.78,
        colour: TILE,
        hipped: true,
    },
    {
        at: [-13.75, -26.48],
        size: [1.5, 0.24, 0.6],
        turn: 0,
        base: 0.78,
        colour: TILE,
        hipped: true,
    },
    {
        at: [-13.75, -27.05],
        size: [0.5, 0.2, 0.5],
        turn: 0.75,
        base: 0.78,
        colour: TILE,
        hipped: true,
    },
    // Bengal Barbecue's rusted tin
    { at: [-12.35, -27.4], size: [1.1, 0.14, 0.4], turn: 1.25, base: 0.55, colour: RUST },
];

function addGables(pieces: Pieces): void {
    for (const { at, size, turn, base, colour, hipped } of ROOFS) {
        const [long, high, wide] = size;
        const put = pieces.group(...at, 1, { turn });
        if (hipped) put(slopes(long, high, wide, 0.45), colour, [0, base + high / 2, 0]);
        else put(wedge(wide, high, long).rotateY(Math.PI / 2), colour, [0, base, 0]);
    }
}

// South Seas Traders, under a square hip of rusted tin.
function addTraders(pieces: Pieces): void {
    const put = pieces.group(-10.2, -27.95, 1, { turn: 0.3 });
    put(slopes(1.15, 0.34, 1.05, 0.25), RUST, [0, 0.82, 0]);
    for (const x of [-0.36, -0.12, 0.12, 0.36])
        addBox(put, '#a8604a', [x - 0.012, x + 0.012], [0.985, 1], [-0.13, 0.13]);
}

// The thatched hut at the Bazaar's east end, whose gables lean out over the way.
function addBazaarHut(pieces: Pieces): void {
    const put = pieces.group(-7.95, -28.95, 1, { turn: 0.12 });
    addBox(put, '#8d6b45', [-0.28, 0.28], [0, 0.6], [-0.5, 0.46], WALL.logs);
    put(prow(0.78, 0.46, 1.12, 1.14), THATCH, [0, 0.56, 0]);
    put(prow(0.86, 0.22, 1.18, 1.02), '#7f6c50', [0, 0.5, 0]);
    addBox(put, '#3d3028', [-0.13, 0.13], [0, 0.32], [0.45, 0.475]);
}

export function addAdventurelandRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const wall = { wall: STUCCO, roof: WHITE, rim: '#efe9db' };
    addBlockHouse(put, {
        ...{ ...wall, high: 0.62, windows: WALL.planks },
        outline: [
            [-9.3, -27.95],
            [-10.9, -27.45],
            [-11.5, -27.3],
            [-11.55, -28.2],
            [-11.1, -28.3],
            [-11.25, -29.2],
            [-10.6, -29.55],
            [-9.4, -29.95],
            [-7.9, -29.95],
            [-7.7, -28.75],
        ],
    });
    addBlockHouse(put, {
        ...{ ...wall, high: 0.78, wall: '#d9b9a2' },
        outline: [
            [-12.45, -27.8],
            [-12.3, -28.4],
            [-12.15, -28.8],
            [-12.5, -29.15],
            [-12.9, -29.05],
            [-14.05, -27.85],
            [-14.65, -27.55],
            [-14.85, -26.9],
            [-14.9, -26.4],
            [-14.6, -26.15],
            [-13, -26.25],
            [-12.9, -26.7],
        ],
    });
    addBlockHouse(put, {
        ...{ ...wall, high: 0.5, wall: '#a8835a', roof: '#8b7355' },
        outline: [
            [-11.65, -28.2],
            [-12, -27.95],
            [-12.4, -27.75],
            [-12.85, -26.75],
            [-12.1, -26.65],
            [-11.65, -26.85],
        ],
    });
    // Pastel upper floors and a stair house on the court's north side
    for (const [x, z, colour] of [
        [-12.75, -28.55, '#a9c4b2'],
        [-13.1, -28, '#e3dccb'],
        [-13.05, -27.2, '#cfc8ba'],
    ] as const) {
        const block = pieces.group(x, z, 1, { turn: 0.75 });
        addBlockHouse(block, {
            ...{ outline: rectangle([-0.22, 0.22], [-0.17, 0.17]), from: 0.76, high: 0.98 },
            ...{ wall: colour, roof: WHITE, rim: '#efe9db' },
        });
    }
    addGables(pieces);
    addTraders(pieces);
    addBazaarHut(pieces);
    // The round corner of River Belle Terrace, and the thatched round patio of the grill
    const corner = pieces.group(-14.5, -26.55);
    corner(new CylinderGeometry(0.5, 0.5, 0.8, 12), '#e6c3ab', [0, 0.4, 0], undefined, WALL.planks);
    corner(new ConeGeometry(0.62, 0.32, 12), TILE, [0, 0.96, 0]);
    const patio = pieces.group(-11.95, -26.6);
    patio(new ConeGeometry(0.44, 0.24, 12), THATCH, [0, 0.52, 0]);
    patio(new CylinderGeometry(0.02, 0.02, 0.42, 5), '#5f4a35', [0, 0.21, 0]);
}
