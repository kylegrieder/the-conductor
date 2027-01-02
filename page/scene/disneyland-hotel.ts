import { ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, type Span } from './boxes';
import { circle, points } from './outline';
import type { Parked } from './parking-structures';
import { addTimber, type Line, type Point } from './timber';
import { addFantasyRoof } from './hotel-roofs';
import { addTower, type Tower } from './hotel-tower';
import { around, type Pieces } from './pieces';
import {
    addGazebo,
    addParasol,
    addSlideTower,
    gazeboFootprints,
    parasolFootprints,
} from './pool-deck';
import { band, slopes } from './shapes';

const PALE = '#e6dfd0';
const GLASS = '#1d3f63';
const FRAME = '#6f9cc0';
const BLUE = '#6fa3c8';
const ROOF = '#cfccc3';

const BLUE_TOWER = { glass: GLASS, frame: FRAME, ends: PALE, crown: BLUE } as const;
const VILLAS = {
    glass: '#33505f',
    frame: '#e9e6dc',
    ends: '#f1eee6',
    crown: '#d99a3c',
    roof: '#e4e3de',
} as const;
const SOUTHWARDS = Math.PI / 2;

export const HOTEL_TOWERS: readonly (Tower & { readonly name: string })[] = [
    {
        ...BLUE_TOWER,
        name: 'Adventure',
        ...{ x: -66.83, z: 5.95, turn: SOUTHWARDS },
        ...{ length: 7.8, height: 4.7, depth: 2.05, floors: 11, bays: 12 },
        ...{ roof: '#b9bdb8', beams: 7 },
    },
    {
        ...BLUE_TOWER,
        name: 'Fantasy',
        ...{ x: -73.35, z: -0.2, turn: 0 },
        ...{ length: 7.8, height: 4.7, depth: 2.2, floors: 11, bays: 12 },
        top: addFantasyRoof,
    },
    {
        ...BLUE_TOWER,
        name: 'Frontier',
        ...{ x: -72.23, z: 16.9, turn: 0 },
        ...{ length: 8.55, height: 5.5, depth: 2, floors: 13, bays: 14 },
        roof: '#a9b9be',
    },
    {
        ...VILLAS,
        name: 'Villas',
        ...{ x: -77.38, z: 13.9, turn: 0 },
        ...{ length: 2.65, height: 5.05, depth: 2, floors: 12, bays: 5 },
    },
    {
        ...VILLAS,
        name: 'Villas wing',
        ...{ x: -77.6, z: 10.52, turn: SOUTHWARDS },
        ...{ length: 4.65, height: 4.75, depth: 2.1, floors: 11, bays: 9 },
    },
    // The western wing steps down towards Walnut Street
    ...(
        [
            [-79.66, 1.9, 4.25, 10, 4],
            [-80.97, 0.72, 3.2, 7, 2],
            [-81.72, 0.78, 2.75, 6, 2],
            [-82.7, 1.18, 2.2, 5, 3],
        ] as const
    ).map(([x, length, height, floors, bays]) => ({
        ...VILLAS,
        name: `Villas steps ${floors}`,
        ...{ x, z: 14, turn: 0, length, height, depth: 1.98, floors, bays },
    })),
];

const VILLA_TOWERS = HOTEL_TOWERS.filter(({ name }) => name.startsWith('Villas'));

// The upright red frame round one bay of the villas, and warm panels among their windows.
function addVillaPanels(pieces: Pieces): void {
    const put = pieces.group(-79.66, 14);
    for (const x of [-0.42, 0.28]) {
        addBox(put, '#a8452f', [x - 0.05, x + 0.05], [0, 4.45], [-1.09, 1.09]);
    }
    addBox(put, '#a8452f', [-0.37, 0.23], [4.36, 4.46], [-1.09, 1.09]);
    // The end of the wing that reaches towards the Frontier Tower
    const end = pieces.group(-77.85, 15.45);
    addBox(end, VILLAS.ends, [-0.75, 0.75], [0, 4.8], [-0.5, 0.52], 1);
    addBox(end, '#e4e3de', [-0.68, 0.68], [4.8, 4.86], [-0.5, 0.45]);
    VILLA_TOWERS.forEach(({ x, z, turn, length, height, depth, floors, bays }, tower) => {
        const wall = pieces.group(x, z, 1, { turn });
        const [rooms, storey] = [length / 2 - 0.16, height / floors];
        for (let i = 0; i < bays * 2; i++) {
            const bay = (i * 7 + tower) % bays;
            const along = -rooms + ((bay + 0.3) / bays) * rooms * 2;
            const up = 0.12 + ((i * 3 + tower) % (floors - 1)) * storey;
            const face = depth / 2 - 0.045;
            addBox(
                wall,
                bay % 3 ? '#e0a93c' : '#d5683a',
                [along, along + 0.09],
                [up, up + 0.24],
                [-face, face],
            );
        }
    });
}

export const HOTEL_GARAGE = { x: [-84, -78.15], z: [-11.15, 3], top: 1.25 } as const;
// The rows of leaning bays on the garage, each as its line, its ends and which way its cars face.
const GARAGE_ROWS = [
    [-83.55, -4.3, 2, 0],
    [-82.05, -8, -6.1, 0],
    [-82.05, -4.9, 2, 0],
    [-81.6, -4.9, 2, Math.PI],
    [-80.75, -9.8, 1.9, 0],
    [-80.3, -9.8, 1.9, Math.PI],
    [-78.6, -10, 1.8, Math.PI],
] as const;
export const hotelGarageBays = (): readonly Parked[] =>
    GARAGE_ROWS.flatMap(([x, from, to, flip]) =>
        Array.from({ length: Math.floor((to - from) / 0.33) }, (_, i) => ({
            at: [x, HOTEL_GARAGE.top + 0.05, from + i * 0.33],
            turn: 1.1 + flip,
        })),
    );

// The garage under its open roof, and the drive that bends up to it from the north.
function addGarage(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const {
        x: [west, east],
        z: [north, south],
        top,
    } = HOTEL_GARAGE;
    addBox(put, '#d9cfba', [west, east], [0, top - 0.02], [north, south], 1);
    addBox(
        put,
        '#b9bbb9',
        [west + 0.06, east - 0.06],
        [top - 0.02, top + 0.03],
        [north + 0.06, south - 0.06],
    );
    for (const [x, z] of [
        [
            [west, east],
            [north, north + 0.06],
        ],
        [
            [west, east],
            [south - 0.06, south],
        ],
        [
            [west, west + 0.06],
            [north + 0.06, south - 0.06],
        ],
        [
            [east - 0.06, east],
            [north + 0.06, south - 0.06],
        ],
    ] satisfies readonly (readonly [Span, Span])[]) {
        addBox(put, PALE, x, [top - 0.02, top + 0.16], z);
    }
    // The ramp inside, seen through its opening
    addBox(put, '#6d7072', [-83.7, -83.05], [top + 0.03, top + 0.045], [-9.7, -6.9]);
    addBox(put, PALE, [-82.95, -82.6], [top + 0.03, top + 0.4], [-9.6, -8.4]);
    const drive: Line = [
        [-78.3, 0.02, -11.9],
        [-80, 0.3, -11.9],
        [-82, 0.72, -11.92],
        [-82.75, 0.88, -11.8],
        [-83.2, 0.98, -11.5],
        [-83.4, 1.06, -11.16],
    ];
    drive.slice(1).forEach((to, i) => {
        const from = drive[i];
        if (!from) return;
        addTimber(put, '#c3c1b8', from, to, 1.05, 0.06);
        const foot = Math.min(from[1], to[1]) - 0.03;
        const [x, z] = [(from[0] + to[0]) / 2, (from[2] + to[2]) / 2];
        if (foot > 0.2) addBox(put, '#cfc8b8', [x - 0.3, x + 0.3], [0, foot], [z - 0.28, z + 0.28]);
    });
}

// The ballrooms, and the red tents over the two ends of their foyer.
function addHalls(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#dcd3c0', [-82.6, -77.5], [0, 1.6], [3.8, 7.5], 1);
    addBox(put, '#93b1cc', [-82.66, -77.44], [1.5, 1.66], [3.74, 7.56]);
    addBox(put, '#ddd3c0', [-82.45, -77.65], [1.66, 1.69], [3.95, 7.35]);
    for (let i = 0; i < 12; i++) {
        const [x, z] = [-82.05 + (i % 6) * 0.8, 4.4 + Math.floor(i / 6) * 1.14 + (i % 2) * 0.57];
        addBox(put, '#e6ded0', [x - 0.38, x + 0.38], [1.69, 1.705], [z - 0.27, z + 0.27]);
    }
    addBox(put, '#d3c8b2', [-77.44, -76], [0, 1.2], [1.85, 6.8], 1);
    addBox(put, ROOF, [-77.4, -76.05], [1.2, 1.24], [1.9, 6.75]);
    addBox(put, '#d3c8b2', [-78.1, -77.5], [0, 1.18], [1.85, 3.7], 1);
    addBox(put, '#cfc6b4', [-83.6, -82.66], [0, 0.8], [3.1, 7.4], 1);
    // A low roof painted green, beside the pool of the villas
    addBox(put, '#d9d0bd', [-83.7, -82.35], [0, 0.82], [10.05, 12.2], 1);
    addBox(put, '#3e5c4c', [-83.6, -82.45], [0.82, 0.85], [10.15, 12.1]);
    addTent(pieces, -75.6, 6.3, 0.92);
    addTent(pieces, -76.45, 3.2, 0.48);
}

function addTent(pieces: Pieces, x: number, z: number, radius: number): void {
    const tent = pieces.group(x, z);
    const eave = 1.27;
    tent(new CylinderGeometry(radius * 0.8, radius * 0.8, eave, 12), '#d8c6a4', [0, eave / 2, 0]);
    tent(new ConeGeometry(radius, radius * 0.75, 12), '#93454a', [0, eave + radius * 0.37, 0]);
    // Every other panel of the cloth is a little paler
    around(6, (angle) => {
        const at = (out: number, up: number, turn: number): Point => [
            Math.sin(angle + turn) * out,
            up,
            Math.cos(angle + turn) * out,
        ];
        const high = eave + radius * 0.72;
        const [left, right] = [at(radius, eave + 0.02, 0), at(radius, eave + 0.02, Math.PI / 6)];
        tent(
            band([left, right], [at(0.02, high, 0), at(0.02, high, Math.PI / 6)]),
            '#ab5f60',
            [0, 0, 0],
        );
    });
}

const LOBBY_POSTS = [-75.3, -74.1, -72.9].flatMap((x) => [-3.7, -2.15].map((z) => [x, z] as const));
const DOOR_POSTS = [-73.15, -72.3, -71.9, -71.05].map((x) => [x, 19.24] as const);
const GAZEBO = [-68, 12.8] as const;

// The lobby, and the wide canopy that cars draw up beneath, with its rows of blue lanterns.
function addLobby(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#e4dccb', [-72.3, -69.3], [0, 0.6], [-3.85, -1.95], 1);
    addBox(put, '#d8d6cf', [-72.36, -69.24], [0.6, 0.7], [-3.91, -1.89]);
    addBox(put, '#77787a', [-72.2, -70.5], [0.7, 0.72], [-3.75, -2.1]);
    addBox(put, '#77787a', [-70.35, -69.4], [0.7, 0.72], [-3.75, -2.1]);
    addBox(put, '#77787a', [-75.5, -72.37], [0.6, 0.72], [-3.95, -1.95]);
    for (const z of [-3.9, -2.95, -2]) {
        addBox(put, '#cfccc3', [-75.5, -72.37], [0.72, 0.76], [z - 0.04, z + 0.04]);
    }
    for (const x of [-74.15, -73.45, -72.75]) {
        for (const z of [-3.6, -2.63, -2.3]) {
            put(new ConeGeometry(0.17, 0.14, 4).rotateY(Math.PI / 4), BLUE, [x, 0.79, z]);
        }
    }
    for (const [x, z] of LOBBY_POSTS) {
        put(new CylinderGeometry(0.05, 0.05, 0.6, 8, 1, true), '#c3c8cc', [x, 0.3, z]);
    }
    // The lift tower on the southern side of the Frontier Tower, and the roof over its door
    addBox(put, PALE, [-72.1, -71.2], [0, 6.05], [17.96, 18.75], 1);
    addBox(put, ROOF, [-72.14, -71.16], [6.05, 6.12], [17.96, 18.79]);
    addBox(put, '#cbb79b', [-73.3, -70.9], [0.42, 0.5], [18.8, 19.35]);
    for (const [x, z] of DOOR_POSTS) {
        addBox(put, PALE, [x - 0.04, x + 0.04], [0, 0.42], [z - 0.04, z + 0.04]);
    }
}

// Where umbrellas stand in the aerial photograph: yellow round the long pool, orange by the bar.
const SHADES: readonly (readonly [colour: string, line: Flat])[] = [
    [
        '#e8c65a',
        [
            -73.9, 3.4, -73.1, 3.6, -73.4, 4.6, -73, 5.2, -72.4, 2.8, -71.9, 2.6, -71.4, 2.45,
            -70.9, 2.6, -70.2, 3.1, -69.95, 2.1, -69.6, 2.6, -69.9, 3.9, -69.75, 5.7, -72.2, 10.4,
            -72.1, 11, -72, 11.6, -76.7, 1.4, -76.4, 1.6, -76.9, 1.7,
        ],
    ],
    ['#dd6c48', [-70.9, 9.65, -70.5, 9.75, -70.2, 11.1, -70, 11.5, -71, 13.8]],
    [
        '#cbb68a',
        [
            -75.2, 11.1, -74.7, 11.1, -74.2, 11.1, -73.7, 11.1, -74.9, 11.5, -74.4, 11.5, -73.9,
            11.5, -73.4, 11.5,
        ],
    ],
    ['#4f9fc4', [-81.6, 12.35, -81.1, 12.45, -80.6, 12.4, -80, 12.3, -79.5, 12.2]],
    ['#dd8a55', [-81.1, 8.75, -80.6, 8.85, -80.1, 8.95, -79.6, 9.1]],
];

function addGardens(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    // The brown shingled bar beside the pools
    addBox(put, '#6d5140', [-71.05, -69.15], [0, 0.55], [7, 9.05], 1);
    put(slopes(2.3, 0.62, 2.5, 0.3), '#66504a', [-70.1, 0.86, 8.02]);
    addGazebo(pieces, ...GAZEBO);
    addSlideTower(pieces, {
        ...{ x: -74.35, z: 8.45, turn: 0.2, base: 0, height: 1.05 },
        colours: ['#e8a13a', '#5fb0b7'],
        frame: '#4a6c86',
    });
    for (const [colour, line] of SHADES) {
        points(line).forEach(({ x, y: z }) => addParasol(put, x, z, colour));
    }
    around(5, (_, i) => {
        const x = -75.9 + i * 0.52;
        addBox(put, '#f1ede2', [x - 0.18, x + 0.18], [0, 0.3], [11.9, 12.2]);
        put(slopes(0.44, 0.13, 0.38, 0), BLUE, [x, 0.365, 12.05]);
    });
}

export function addDisneylandHotel(pieces: Pieces): void {
    HOTEL_TOWERS.forEach((tower) => addTower(pieces, tower));
    addVillaPanels(pieces);
    addGarage(pieces);
    addHalls(pieces);
    addLobby(pieces);
    addGardens(pieces);
}

const box = (x0: number, x1: number, z0: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];

export const disneylandHotelFootprints = (): readonly Flat[] => [
    ...HOTEL_TOWERS.map(({ x, z, turn, length, depth }) => {
        const [wide, deep] = turn ? [depth / 2, length / 2] : [length / 2, depth / 2];
        return box(x - wide, x + wide, z - deep, z + deep);
    }),
    box(-84, -78.15, -11.15, 3),
    box(-83.75, -78.2, -12.45, -11.3),
    // The halls, with open ground between them and the garage
    box(-82.66, -77.44, 3.74, 7.56),
    box(-83.6, -82.66, 3.1, 7.4),
    box(-77.44, -76, 1.85, 6.8),
    box(-78.1, -77.44, 1.85, 3.74),
    box(-76.3, -74.9, 5.6, 7),
    box(-76.8, -76.1, 2.85, 3.55),
    box(-83.7, -82.35, 10.05, 12.2),
    box(-78.6, -77.1, 14.9, 15.97),
    box(-72.1, -71.2, 17.9, 18.75),
    box(-72.3, -69.3, -3.85, -1.95),
    box(-71.05, -69.15, 7, 9.05),
    // The cabanas by the slides
    box(-76.1, -73.6, 11.85, 12.25),
    ...[...LOBBY_POSTS, ...DOOR_POSTS].map(([x, z]) => circle(x, z, 0.05)),
    ...SHADES.flatMap(([, line]) => parasolFootprints(line)),
    ...gazeboFootprints(...GAZEBO),
];
