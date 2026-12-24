import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    type Mesh,
    type Object3D,
} from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import type { Uniforms } from './materials';
import { circle } from './outline';
import { around, createPieces, type Put } from './pieces';
import { addRow, slopes, type Row } from './storefronts';

const TIMBER = '#4e3b2e';
const SHINGLE = '#7f7461';
const SLATE = '#6c8083';
const TILE = '#a65145';
const PLASTER = '#e6d9a8';
const STONE = '#a59a94';
const BRICK = '#b5814f';
const CREAM = '#efe6cf';
const GOLD = '#d4af37';
const DUMBO = [0.85, -50.7] as const;
const TEA_CUPS = [6.7, -48.55] as const;
const { halfTimber, brick, bare } = WALL;

const cottage = { trim: TIMBER, pattern: halfTimber } as const;
const gable = (colour: string) => ({ kind: 'gable', colour }) as const;
const hip = (colour: string) => ({ kind: 'hip', colour }) as const;

// The village around the carrousel, each row walked from south to north.
export const VILLAGE: readonly Row[] = [
    {
        from: [-1.1, -42.3],
        to: [-0.75, -43.8],
        depth: 0.6,
        fronts: [
            {
                name: 'Castle shops',
                width: 0.7,
                storeys: 1.8,
                wall: '#e0a68f',
                trim: CREAM,
                crown: 'stepped',
            },
            {
                name: 'Bibbidi Bobbidi Boutique',
                width: 0.8,
                storeys: 1.7,
                wall: '#eadbb0',
                ...cottage,
                roof: gable('#7a6152'),
            },
        ],
    },
    {
        from: [-0.8, -44],
        to: [-1.5, -44.75],
        depth: 0.6,
        fronts: [
            {
                name: 'Snow White’s Enchanted Wish',
                width: 1,
                storeys: 2,
                wall: '#b3988e',
                trim: '#5a4636',
                pattern: brick,
                roof: hip('#6f706c'),
            },
        ],
    },
    {
        from: [-1.45, -45.5],
        to: [-1.95, -47.2],
        depth: 0.6,
        fronts: [
            {
                name: 'Pinocchio’s Daring Journey',
                width: 1,
                storeys: 2,
                wall: '#c8372f',
                trim: '#f2ede0',
                pattern: halfTimber,
                roof: gable(SHINGLE),
            },
            {
                name: 'Pinocchio’s neighbour',
                width: 0.7,
                storeys: 2,
                wall: PLASTER,
                ...cottage,
                roof: gable(TILE),
            },
        ],
    },
    {
        from: [-1.95, -47.2],
        to: [-2.8, -47.95],
        depth: 0.6,
        fronts: [
            {
                name: 'The red-roofed houses',
                width: 0.6,
                storeys: 2.1,
                wall: '#e0c98a',
                trim: '#3e8080',
                pattern: halfTimber,
                roof: gable(TILE),
            },
            {
                name: 'The last red roof',
                width: 0.6,
                storeys: 1.8,
                wall: '#e2cba0',
                ...cottage,
                roof: hip(TILE),
            },
        ],
    },
    {
        from: [0.75, -42.7],
        to: [1, -44.25],
        side: 'right',
        depth: 0.6,
        fronts: [
            {
                name: 'Peter Pan’s Flight, south',
                width: 0.8,
                storeys: 1.4,
                wall: '#c5cdb4',
                ...cottage,
                roof: hip(SHINGLE),
            },
            {
                name: 'Peter Pan’s Flight',
                width: 0.75,
                storeys: 1.6,
                wall: '#c5cdb4',
                ...cottage,
                roof: gable(SHINGLE),
            },
        ],
    },
    {
        from: [1.1, -44.75],
        to: [1.3, -45.9],
        side: 'right',
        depth: 0.6,
        fronts: [
            {
                name: 'The green roof',
                width: 0.5,
                storeys: 1.5,
                wall: PLASTER,
                ...cottage,
                roof: hip('#55705c'),
            },
            {
                name: 'The tall house',
                width: 0.65,
                storeys: 2.2,
                wall: PLASTER,
                ...cottage,
                roof: gable('#75554a'),
            },
        ],
    },
    {
        from: [1.6, -46.1],
        to: [2.8, -48],
        side: 'right',
        depth: 0.6,
        fronts: [
            {
                name: 'Toad Hall’s wing',
                width: 0.7,
                storeys: 1.8,
                wall: BRICK,
                trim: '#cdbf9f',
                pattern: brick,
                roof: gable(SLATE),
            },
            {
                name: 'Mr. Toad’s Wild Ride',
                width: 0.8,
                storeys: 2,
                wall: BRICK,
                trim: '#cdbf9f',
                pattern: brick,
                crown: 'stepped',
            },
            {
                name: 'Toad Hall’s north wing',
                width: 0.6,
                storeys: 1.7,
                wall: '#cdbf9f',
                trim: BRICK,
                pattern: brick,
                roof: hip(SLATE),
            },
        ],
    },
];

interface RoundTower {
    readonly x: number;
    readonly z: number;
    readonly radius: number;
    readonly height: number;
    readonly spire: number;
    readonly wall: string;
    readonly roof: string;
}

const TOWERS: readonly RoundTower[] = [
    // The twin cones beside Pinocchio's Daring Journey
    {
        x: -1.1,
        z: -45.75,
        radius: 0.27,
        height: 0.95,
        spire: 0.85,
        wall: '#d8b784',
        roof: '#8fa5ae',
    },
    { x: -1.2, z: -46.3, radius: 0.2, height: 0.9, spire: 0.75, wall: '#9a8e7d', roof: '#8fa5ae' },
    // Toad Hall
    { x: 2.95, z: -47.45, radius: 0.26, height: 1, spire: 0.6, wall: '#cdbf9f', roof: '#7e827e' },
    { x: 2.15, z: -46.2, radius: 0.15, height: 1.2, spire: 0.5, wall: BRICK, roof: '#7e827e' },
    // Beside Snow White's Enchanted Wish
    { x: -1.45, z: -45.1, radius: 0.18, height: 0.9, spire: 0.5, wall: '#7f8ea8', roof: '#6f706c' },
];

const CHIMNEYS = [
    [1.75, -45.5],
    [1.35, -43.4],
    [2.3, -46.7],
    [2.5, -46.55],
    [2.75, -47],
    [3.2, -47.35],
    [2.1, -46.65],
    [-2.45, -47.05],
    [-1.95, -46.2],
] as const;

function addRoundTower(put: Put, { radius, height, spire, wall, roof }: RoundTower): void {
    put(new CylinderGeometry(radius, radius * 1.06, height, 12), wall, [0, height / 2, 0]);
    put(new CylinderGeometry(radius * 1.15, radius, 0.05, 12), TIMBER, [0, height, 0]);
    put(new ConeGeometry(radius * 1.3, spire, 12), roof, [0, height + spire / 2, 0]);
    put(new ConeGeometry(0.012, 0.16, 4), '#4a4a4c', [0, height + spire + 0.05, 0]);
}

interface SquareTower {
    readonly width: number;
    readonly height: number;
    readonly walls: string;
    readonly top: string;
    readonly roof: string;
    readonly spire: number;
    readonly pattern?: number;
    readonly clock?: boolean;
}

function addSquareTower(put: Put, tower: SquareTower): void {
    const { width, height, walls, top, roof, spire, pattern = bare, clock = false } = tower;
    const head = 0.34;
    const base = height - head;
    put(new BoxGeometry(width, base, width), walls, [0, base / 2, 0], undefined, pattern);
    put(new BoxGeometry(width * 1.3, 0.05, width * 1.3), TIMBER, [0, base, 0]);
    put(new BoxGeometry(width * 1.1, head, width * 1.1), top, [0, base + head / 2, 0]);
    put(slopes(width * 1.45, spire, width * 1.45, 0.06), roof, [0, height + spire / 2, 0]);
    if (!clock) return;
    around(4, (angle) => {
        const face = new CylinderGeometry(width * 0.36, width * 0.36, 0.02, 14).rotateX(
            Math.PI / 2,
        );
        const reach = width * 0.56;
        const at = [Math.sin(angle) * reach, base + head / 2, Math.cos(angle) * reach] as const;
        put(face, '#f6f2e4', at, (piece) => {
            piece.rotation.y = angle;
        });
    });
}

function addClockTowers(group: (x: number, z: number, turn?: number) => Put): void {
    // The boutique's pink tower, with its flared teal roof
    addSquareTower(group(-0.42, -42.85, 0.5), {
        width: 0.42,
        height: 1.35,
        walls: '#e0a68f',
        top: '#ead0b8',
        roof: '#6fa9a6',
        spire: 0.55,
        clock: true,
    });
    addSquareTower(group(-0.95, -44.75, 0.7), {
        width: 0.5,
        height: 1.4,
        walls: '#b3988e',
        top: PLASTER,
        roof: '#6f706c',
        spire: 0.7,
    });
    // Peter Pan's Flight, under a needle with a galleon on top
    const pan = group(0.95, -44.5, 0.3);
    addSquareTower(pan, {
        width: 0.36,
        height: 1.3,
        walls: '#6b4a3a',
        top: '#dcb878',
        roof: '#7a4a42',
        spire: 0.3,
        pattern: halfTimber,
        clock: true,
    });
    pan(new ConeGeometry(0.06, 0.95, 6), '#4a3a36', [0, 2, 0]);
    pan(new SphereGeometry(0.04, 6, 5), '#b9a36a', [0, 2.52, 0]);
    // The Red Rose Taverne
    addSquareTower(group(-4.15, -48.35, 0.2), {
        width: 0.42,
        height: 1.6,
        walls: '#ddbe7c',
        top: '#8a857b',
        roof: '#7e5a58',
        spire: 0.55,
        clock: true,
    });
}

// Broad halls under steep roofs with a wavy, pink-flecked look.
function addTavern(group: (x: number, z: number, turn?: number) => Put): void {
    for (const [x, z, width, depth, height] of [
        [-3.2, -48.45, 1.3, 0.95, 1],
        [-5.5, -48.75, 2.1, 0.75, 0.9],
    ] as const) {
        const put = group(x, z);
        put(
            new BoxGeometry(width, height, depth),
            '#ddbe7c',
            [0, height / 2, 0],
            undefined,
            halfTimber,
        );
        put(slopes(width * 1.18, 0.26, depth * 1.24, 0.78), '#a67a74', [0, height + 0.11, 0]);
        put(slopes(width * 0.95, 0.5, depth * 0.98, 0.3), '#7e5a58', [0, height + 0.47, 0]);
    }
}

function addThatch(put: Put): void {
    put(new BoxGeometry(1.1, 0.5, 0.75), PLASTER, [0, 0.25, 0], undefined, halfTimber);
    const lump = (x: number, z: number, size: number) =>
        put(new SphereGeometry(size, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#c9ae7a', [
            x,
            0.46,
            z,
        ]);
    lump(-0.25, 0, 0.5);
    lump(0.3, 0.05, 0.42);
    put(new BoxGeometry(0.12, 0.4, 0.12), '#a8694c', [0.3, 1, 0]);
}

// Alice's caterpillars ride down a deck of giant leaves on the outside of the building.
function addAlice(put: Put): void {
    const turn = (piece: Object3D) => {
        piece.rotation.y = -0.73;
    };
    for (const [x, y, z, length] of [
        [0, 0.55, 0, 1.7],
        [0.12, 0.28, -0.35, 1.5],
    ] as const) {
        put(new BoxGeometry(length, 0.05, 0.3), '#2f5a48', [x, y, z], turn);
        put(new BoxGeometry(length, 0.09, 0.03), '#8fc0a2', [x + 0.1, y + 0.05, z - 0.12], turn);
    }
    const leaves = ['#c23c86', '#8fa8d0', '#7e5aa0', '#c23c86', '#5f9a5a'];
    leaves.forEach((colour, i) => {
        const at = [-0.75 + i * 0.36, 0.18 + (i % 2) * 0.12, -1 + i * 0.32] as const;
        put(new SphereGeometry(0.17, 8, 6), colour, at, (leaf) => {
            leaf.scale.set(1.2, 0.35, 0.8);
        });
    });
}

// Battlements hide the edges of the ride buildings: tan at the back, grey beside the castle.
function addBattlements(group: (x: number, z: number, turn?: number) => Put): void {
    const [tan, grey] = [
        ['#b9a27e', '#c2ac90'],
        ['#7d8795', '#cfc6b4'],
    ] as const;
    const walls = [
        {
            colours: tan,
            corners: [
                [5, -46.4],
                [6.7, -45],
                [5.6, -43.4],
            ],
        },
        {
            colours: grey,
            corners: [
                [5.6, -43.4],
                [5.05, -41.85],
                [2.75, -41.5],
            ],
        },
        {
            colours: grey,
            corners: [
                [-1.9, -41.45],
                [-2.8, -42.35],
                [-3.1, -42.95],
                [-3.9, -42.55],
                [-4.65, -43.5],
            ],
        },
    ] as const;
    walls.forEach((wall) => addBattlement(group, wall.corners, wall.colours));
}

function addBattlement(
    group: (x: number, z: number, turn?: number) => Put,
    corners: readonly (readonly [x: number, z: number])[],
    [colour, coping]: readonly [string, string],
): void {
    corners.slice(1).forEach(([x1, z1], i) => {
        const [x0, z0] = corners[i] ?? [x1, z1];
        const length = Math.hypot(x1 - x0, z1 - z0);
        const put = group((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0));
        put(new BoxGeometry(length, 1.05, 0.08), colour, [0, 0.525, 0]);
        const teeth = Math.round(length / 0.22);
        for (let j = 0; j < teeth; j++) {
            const x = ((j + 0.5) / teeth - 0.5) * length;
            put(new BoxGeometry(0.11, 0.1, 0.08), coping, [x, 1.1, 0]);
        }
    });
}

// Fantasy Faire's open theatre, a tent under a spiked cupola.
function addRoyalTheatre(put: Put): void {
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.78, 0.25, Math.cos(angle) * 0.78] as const;
        put(new CylinderGeometry(0.025, 0.025, 0.5, 5), '#8c5a8a', at);
    });
    put(new CylinderGeometry(0.22, 0.98, 0.32, 16), '#dcc6a4', [0, 0.64, 0]);
    put(new CylinderGeometry(0.99, 0.99, 0.05, 16), '#b0567a', [0, 0.49, 0]);
    put(new CylinderGeometry(0.2, 0.2, 0.16, 10), '#5a63a8', [0, 0.86, 0]);
    put(new ConeGeometry(0.27, 0.42, 10), '#6f4f98', [0, 1.14, 0]);
    put(new ConeGeometry(0.02, 0.25, 5), '#d4af37', [0, 1.44, 0]);
}

// Sixteen elephants fly around a brass hub with a balloon on top.
function addDumbo(put: Put): void {
    put(new CylinderGeometry(0.9, 0.92, 0.05, 24), '#7fb4d8', [0, 0.025, 0]);
    put(new CylinderGeometry(0.24, 0.42, 0.34, 12), '#3b4ba0', [0, 0.2, 0]);
    put(new CylinderGeometry(0.2, 0.26, 0.1, 12), '#c22f5a', [0, 0.42, 0]);
    put(new CylinderGeometry(0.09, 0.16, 0.42, 10), '#b07a45', [0, 0.66, 0]);
    put(new SphereGeometry(0.2, 12, 9), '#e2b64a', [0, 1.02, 0]);
    put(new SphereGeometry(0.06, 8, 6), '#6e5a4a', [0, 1.26, 0]);
    around(16, (angle, i) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        const y = 0.42 + 0.12 * Math.sin(angle * 2);
        const turned = (piece: Object3D) => {
            piece.rotation.y = angle + Math.PI / 2;
        };
        put(new BoxGeometry(0.6, 0.015, 0.02), '#b07a45', [x * 0.45, y - 0.04, z * 0.45], turned);
        put(new SphereGeometry(0.075, 7, 5), '#7f8696', [x * 0.8, y, z * 0.8], (body) => {
            turned(body);
            body.scale.z = 1.3;
        });
        const hats = ['#c8372f', '#e2b64a', '#3f8f6a', '#7a62b0'];
        put(new ConeGeometry(0.035, 0.07, 6), hats[i % 4] ?? GOLD, [x * 0.8, y + 0.1, z * 0.8]);
    });
}

// Eighteen cups on three turntables.
function addTeaCups(put: Put): void {
    put(new CylinderGeometry(1.05, 1.05, 0.03, 28), '#b0305e', [0, 0.02, 0]);
    const cups = ['#f3c6d4', '#bfe0d2', '#f4e3a6', '#c9bfe8', '#a9d3ec', '#f2b48c'];
    around(3, (angle, table) => {
        const [x, z] = [Math.sin(angle) * 0.54, Math.cos(angle) * 0.54];
        put(new CylinderGeometry(0.44, 0.44, 0.03, 20), '#7e5aa0', [x, 0.04, z]);
        around(6, (turn, i) => {
            const at = [x + Math.sin(turn) * 0.3, 0.12, z + Math.cos(turn) * 0.3] as const;
            put(new CylinderGeometry(0.1, 0.06, 0.12, 9), cups[(i + table) % 6] ?? CREAM, at);
            put(new CylinderGeometry(0.03, 0.03, 0.02, 6), '#ffffff', [at[0], 0.19, at[2]]);
        });
    });
}

function addWishingWell(put: Put): void {
    put(new CylinderGeometry(0.1, 0.11, 0.09, 10), STONE, [0, 0.045, 0]);
    for (const x of [-0.09, 0.09]) {
        put(new CylinderGeometry(0.013, 0.013, 0.36, 5), CREAM, [x, 0.18, 0]);
    }
    put(slopes(0.36, 0.2, 0.36, 0.1), '#5fa79c', [0, 0.45, 0]);
}

// Where the houses, towers and open-air rides stand, so that no queue starts inside one.
export function villageFootprints(): readonly Flat[] {
    const rows = VILLAGE.map(({ from, to, side = 'left', depth }): Flat => {
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const back = (side === 'left' ? depth : -depth) / Math.hypot(dx, dz);
        const [bx, bz] = [dz * back, -dx * back];
        return [...from, ...to, to[0] + bx, to[1] + bz, from[0] + bx, from[1] + bz];
    });
    const towers = TOWERS.map(({ x, z, radius }) => circle(x, z, radius));
    return [...rows, ...towers, circle(...DUMBO, 0.95), circle(...TEA_CUPS, 1.05)];
}

export function createFantasyland(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true });
    const group = (x: number, z: number, turn = 0) => pieces.group(x, z, 1, { turn });
    VILLAGE.forEach((houses) => addRow(pieces, houses));
    TOWERS.forEach((tower) => addRoundTower(group(tower.x, tower.z), tower));
    for (const [x, z] of CHIMNEYS) {
        const put = group(x, z);
        put(new BoxGeometry(0.1, 1.5, 0.1), '#a8694c', [0, 0.75, 0]);
        put(new BoxGeometry(0.13, 0.04, 0.13), '#c9b08c', [0, 1.5, 0]);
    }
    addClockTowers(group);
    addTavern(group);
    addThatch(group(4.35, -48.1, -0.3));
    addAlice(group(6, -45.95));
    addBattlements(group);
    addRoyalTheatre(group(-4, -37.1));
    addDumbo(group(...DUMBO));
    addTeaCups(group(...TEA_CUPS));
    addWishingWell(group(2.9, -40.8));
    return pieces.build(uniforms);
}
