import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, type Mesh } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { WALL } from './architecture';
import type { Uniforms } from './materials';
import { addAlice, ALICE, aliceFootprints } from './alice';
import { addCaseyStation, addDarkRides } from './dark-rides';
import { addDumboPavilion } from './dumbo-pavilion';
import { addFantasylandRoofs } from './fantasyland-roofs';
import { addDumbo, addTeaParty, DUMBO, TEA_CUPS } from './fantasyland-rides';
import { addMallGardens } from './mall-gardens';
import { circle } from './outline';
import { around, createPieces, type Put } from './pieces';
import { addSmallWorldGrounds } from './small-world-grounds';
import { addStorybook } from './storybook';
import { addRow, rowFootprint, slopes, type Row } from './storefronts';

const TIMBER = '#4e3b2e';
const SHINGLE = '#7f7461';
const SLATE = '#6c8083';
const TILE = '#a65145';
const PLASTER = '#e6d9a8';
const STONE = '#a59a94';
const BRICK = '#b5814f';
const CREAM = '#efe6cf';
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

const CASEY_STATION = [-0.92, -51.4] as const;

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
    // The twin cones between Pinocchio's Daring Journey and the Red Rose Taverne
    {
        x: -1.62,
        z: -46.95,
        radius: 0.27,
        height: 0.95,
        spire: 0.85,
        wall: '#d8b784',
        roof: '#8fa5ae',
    },
    {
        x: -1.83,
        z: -47.46,
        radius: 0.2,
        height: 0.9,
        spire: 0.75,
        wall: '#9a8e7d',
        roof: '#8fa5ae',
    },
    // Toad Hall
    { x: 2.95, z: -47.45, radius: 0.26, height: 1, spire: 0.6, wall: '#cdbf9f', roof: '#7e827e' },
    { x: 2.15, z: -46.2, radius: 0.15, height: 1.2, spire: 0.5, wall: BRICK, roof: '#7e827e' },
    // Beside Snow White's Enchanted Wish
    { x: -1.45, z: -45.1, radius: 0.18, height: 0.9, spire: 0.5, wall: '#a08a7a', roof: '#6f706c' },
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

// Battlements hide the edges of the ride buildings: tan at the back, grey beside the castle.
function addBattlements(group: (x: number, z: number, turn?: number) => Put): void {
    const [tan, grey] = [
        ['#b9a27e', '#c2ac90'],
        ['#788291', '#8c9097', WALL.stone],
    ] as const;
    const walls = [
        {
            colours: tan,
            corners: [
                // Set back behind the doors of Alice's ride
                [4.89, -46.2],
                [6.67, -44.94],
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
    [colour, coping, pattern]: readonly [string, string, pattern?: number],
): void {
    corners.slice(1).forEach(([x1, z1], i) => {
        const [x0, z0] = corners[i] ?? [x1, z1];
        const length = Math.hypot(x1 - x0, z1 - z0);
        const put = group((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0));
        put(new BoxGeometry(length, 1.05, 0.08), colour, [0, 0.525, 0], undefined, pattern);
        const teeth = Math.round(length / 0.22);
        for (let j = 0; j < teeth; j++) {
            const x = ((j + 0.5) / teeth - 0.5) * length;
            put(new BoxGeometry(0.11, 0.1, 0.08), coping, [x, 1.1, 0], undefined, pattern);
        }
    });
}

// Fantasy Faire's open theatre, a tent under a spiked cupola.
function addRoyalTheatre(put: Put): void {
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.78, 0.25, Math.cos(angle) * 0.78] as const;
        put(new CylinderGeometry(0.025, 0.025, 0.5, 5), '#8c5a8a', at);
    });
    for (let i = 0; i < 16; i++) {
        const [from, wide] = [(i / 16) * Math.PI * 2, Math.PI / 8];
        const slice = new CylinderGeometry(0.22, 0.98, 0.32, 1, 1, true, from, wide);
        put(slice, ['#2f62b8', '#3f8fd0', '#2f62b8', '#5cb8c4'][i % 4] ?? '#2f62b8', [0, 0.64, 0]);
    }
    put(new CylinderGeometry(0.99, 0.99, 0.05, 16), '#e2c27a', [0, 0.49, 0]);
    put(new CylinderGeometry(0.2, 0.2, 0.16, 10), '#5cb8c4', [0, 0.86, 0]);
    put(new ConeGeometry(0.27, 0.42, 10), '#2f62b8', [0, 1.14, 0]);
    put(new ConeGeometry(0.02, 0.25, 5), '#d4af37', [0, 1.44, 0]);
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
    const rows = VILLAGE.map(rowFootprint);
    const towers = TOWERS.map(({ x, z, radius }) => circle(x, z, radius));
    return [
        ...rows,
        ...towers,
        ...aliceFootprints(),
        circle(-0.95, -44.75, 0.3),
        circle(...CASEY_STATION, 0.24),
        circle(...DUMBO, 1),
        circle(...TEA_CUPS, 1.14),
    ];
}

export function createFantasyland(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true, rooted: true });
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
    addAlice(group(...ALICE));
    addDarkRides(pieces);
    addCaseyStation(group(...CASEY_STATION, 0.3));
    addBattlements(group);
    addRoyalTheatre(group(-4, -37.1));
    addDumbo(group(...DUMBO));
    addDumboPavilion(pieces);
    addFantasylandRoofs(pieces);
    addTeaParty(group(...TEA_CUPS));
    addWishingWell(group(2.9, -40.8));
    addSmallWorldGrounds(pieces, map);
    addMallGardens(pieces);
    addStorybook(pieces);
    return pieces.build(uniforms);
}
