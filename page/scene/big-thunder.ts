import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addThunderRocks, thunderRockFootprints } from './big-thunder-rocks';
import { addThunderTrack } from './big-thunder-track';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { addBoulder, addButte } from './rock-shapes';
import { wedge } from './shapes';
import { addTimber } from './timber';

const [BOARD, REDDISH, SHINGLE, TIN] = ['#6a5140', '#6f4638', '#685e53', '#93756b'];
const [POST, IVORY] = ['#3f3028', '#e0d7c0'];

// Along the loading track, from the way in to the mountain towards the train shed.
export const STATION = { x: -12.55, z: -40.07, turn: -0.463 } as const;

// An open shed on posts over a track, with a steep shingle roof.
function addShed(put: Put, x: number, z: number, long: number, colour: string): void {
    const eaves = 0.48;
    const roof = wedge(0.78, 0.38, long).rotateY(Math.PI / 2);
    put(roof, SHINGLE, [x, eaves, z]);
    for (const end of [-1, 1]) {
        const gable = wedge(0.68, 0.33, 0.02).rotateY(Math.PI / 2);
        put(gable, colour, [x + end * (long / 2 + 0.006), eaves, z]);
        for (const side of [-0.33, 0.33]) {
            for (const inward of [0.04, 0.5]) {
                const at = [x + end * (long / 2 - inward), eaves / 2, z + side] as const;
                put(new BoxGeometry(0.035, eaves, 0.035), POST, at);
            }
            put(new BoxGeometry(long, 0.035, 0.035), POST, [x, eaves - 0.02, z + side]);
        }
    }
    put(new BoxGeometry(0.16, 0.1, 0.16), '#d8d4c6', [x + long * 0.2, eaves + 0.21, z + 0.16]);
}

function addCabin(put: Put, x: number, z: number, colour: string): void {
    put(new BoxGeometry(0.42, 0.42, 0.34), colour, [x, 0.21, z]);
    put(wedge(0.5, 0.26, 0.44), SHINGLE, [x, 0.42, z]);
    put(wedge(0.42, 0.21, 0.36), colour, [x, 0.42, z]);
    put(new BoxGeometry(0.36, 0.015, 0.3), TIN, [x, 0.27, z + 0.28], (roof) => {
        roof.rotation.x = 0.55;
    });
    put(new CylinderGeometry(0.018, 0.018, 0.36, 5), '#4a4542', [x + 0.12, 0.72, z - 0.06]);
}

const CABINS = [
    [-0.98, 0.4],
    [0.98, 0.42],
] as const;

function addStation(pieces: Pieces): void {
    const put = pieces.group(STATION.x, STATION.z, 1, { turn: STATION.turn });
    addShed(put, 0, 0, 1.5, REDDISH);
    addShed(put, 0.35, 0.8, 1.3, BOARD);
    CABINS.forEach(([x, z], i) => addCabin(put, x, z, i ? BOARD : REDDISH));
    // Signal lamps on posts
    for (const [x, colour] of [
        [-1.15, '#c23a30'],
        [1.2, '#3f8a5a'],
    ] as const) {
        put(new BoxGeometry(0.022, 0.62, 0.022), POST, [x, 0.31, -0.2]);
        put(new CylinderGeometry(0.035, 0.035, 0.07, 6), colour, [x, 0.6, -0.2]);
    }
    put(new BoxGeometry(2.2, 0.05, 0.18), '#6a5340', [0, 0.09, -0.22]);
    put(new BoxGeometry(2.2, 0.05, 0.3), '#6a5340', [0, 0.09, 0.27]);
}

// The jaws, spine and ribs of a dinosaur in the rock over the creek, facing the station.
function addBones(put: Put): void {
    // The wall runs back from the track towards the east
    const wall = (x: number) => -41.6 - Math.max(0, x + 13) * 0.16;
    const skull = (y: number, tilt: number, thick: number) =>
        put(new BoxGeometry(0.24, thick, 0.1), IVORY, [-13.02, y, wall(-13.02)], (bone) => {
            bone.rotation.z = tilt;
        });
    skull(0.56, 0.12, 0.09);
    skull(0.43, -0.22, 0.045);
    put(new BoxGeometry(0.05, 0.04, 0.02), '#3a2a22', [-12.99, 0.58, wall(-12.99) + 0.055]);
    addTimber(put, IVORY, [-12.88, 0.54, wall(-12.88)], [-11.9, 0.66, wall(-11.9)], 0.035);
    for (let i = 0; i < 7; i++) {
        const size = 0.2 - Math.abs(i - 2) * 0.014;
        const rib = new TorusGeometry(size, 0.017, 4, 6, Math.PI * 0.9).rotateY(0.55);
        const x = -12.7 + i * 0.125;
        put(rib.rotateZ(-0.2), IVORY, [x, 0.45, wall(x) + 0.01]);
    }
}

function addCreek(put: Put): void {
    for (const [x, z, size] of [
        [-12.95, -41.12, 0.12],
        [-12.6, -41.22, 0.15],
        [-12.2, -41.32, 0.11],
        [-11.95, -41.05, 0.13],
        [-11.65, -41.5, 0.12],
        [-12.45, -40.85, 0.1],
    ] as const) {
        addBoulder(put, [x, z], size);
    }
}

interface House {
    readonly x: number;
    readonly z: number;
    readonly wide: number;
    readonly high: number;
    readonly wall: string;
    readonly trim: string;
    readonly front: 'flat' | 'curved' | 'gable';
    readonly balcony?: true;
}

// The false fronts of Rainbow Ridge, from north to south, facing the track.
export const RAINBOW_RIDGE: readonly House[] = [
    { x: -9.98, z: -41.95, wide: 0.36, high: 0.7, wall: '#e6dcc0', trim: '#5e9a94', front: 'flat' },
    {
        x: -9.96,
        z: -41.52,
        wide: 0.32,
        high: 0.42,
        wall: '#d8d2c4',
        trim: '#6f7276',
        front: 'gable',
    },
    {
        x: -9.78,
        z: -40.95,
        wide: 0.38,
        high: 0.66,
        wall: '#e4e0d2',
        trim: '#3f6b52',
        front: 'curved',
        balcony: true,
    },
    {
        x: -9.62,
        z: -40.53,
        wide: 0.36,
        high: 0.78,
        wall: '#a8957a',
        trim: '#b0403a',
        front: 'flat',
    },
    {
        x: -9.48,
        z: -40.16,
        wide: 0.28,
        high: 0.5,
        wall: '#c9b48a',
        trim: '#7a4a38',
        front: 'gable',
    },
    { x: -9.38, z: -39.84, wide: 0.3, high: 0.66, wall: '#b98a6a', trim: '#e6dcc0', front: 'flat' },
    {
        x: -9.34,
        z: -39.5,
        wide: 0.3,
        high: 0.56,
        wall: '#9aa08a',
        trim: '#5a4434',
        front: 'curved',
    },
];
const HOUSE_DEPTH = 0.3;
const LEDGE = 0.16;

function addHouse(pieces: Pieces, house: House): void {
    const { x, z, wide, high, wall, trim, front, balcony } = house;
    const put = pieces.group(x, z, 1, { turn: -Math.PI / 2, base: LEDGE });
    const eaves = front === 'flat' ? high - 0.14 : high - 0.08;
    const body = new BoxGeometry(wide, eaves, HOUSE_DEPTH);
    put(body, wall, [0, eaves / 2, 0], undefined, WALL.planks);
    const face = HOUSE_DEPTH / 2;
    if (front === 'gable') {
        put(wedge(wide * 1.1, 0.2, HOUSE_DEPTH * 1.1), trim, [0, eaves, 0]);
        put(wedge(wide * 0.96, 0.17, 0.02), wall, [0, eaves, face + 0.012]);
    } else {
        put(new BoxGeometry(wide * 0.98, 0.015, HOUSE_DEPTH), '#8a8076', [0, eaves + 0.01, 0]);
        const sign = [0, high - 0.09, face + 0.008] as const;
        put(new BoxGeometry(wide * 1.04, 0.2, 0.025), wall, [0, high - 0.1, face - 0.006]);
        put(new BoxGeometry(wide * 0.8, 0.055, 0.012), trim, [sign[0], sign[1], sign[2] + 0.004]);
        put(new BoxGeometry(wide * 1.1, 0.025, 0.05), trim, [0, high, face]);
    }
    if (front === 'curved') {
        const arch = new CylinderGeometry(wide * 0.4, wide * 0.4, 0.025, 10, 1, false, 0, Math.PI);
        put(
            arch.rotateZ(Math.PI / 2).rotateY(Math.PI / 2),
            wall,
            [0, high, face - 0.004],
            (top) => {
                top.scale.y = 0.45;
            },
        );
    }
    put(new BoxGeometry(0.08, 0.17, 0.012), '#3d2f28', [0, 0.1, face + 0.006]);
    put(new BoxGeometry(wide * 1.02, 0.014, 0.12), trim, [0, 0.25, face + 0.05], (roof) => {
        roof.rotation.x = 0.3;
    });
    if (balcony) put(new BoxGeometry(wide * 0.9, 0.09, 0.012), trim, [0, 0.33, face + 0.09]);
}

function addTown(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z] of [
        [-9.9, -41.75],
        [-9.68, -40.75],
        [-9.36, -39.9],
    ] as const) {
        addButte(put, [x, z], [0.72, 1.15], [-0.02, LEDGE + 0.012]);
    }
    RAINBOW_RIDGE.forEach((house) => addHouse(pieces, house));
    // The fall between the houses, and the shed on the rocks behind it
    addButte(put, [-9.6, -41.27], [0.34, 0.24], [0, 0.55]);
    put(new BoxGeometry(0.02, 0.42, 0.14), '#dfe9ea', [-9.8, 0.33, -41.25]);
    addButte(put, [-9.2, -41.1], [0.5, 0.5], [0, 0.5]);
    put(new BoxGeometry(0.28, 0.24, 0.26), '#b39a72', [-9.2, 0.6, -41.1], undefined, WALL.planks);
    put(wedge(0.34, 0.14, 0.32).rotateY(Math.PI / 2), SHINGLE, [-9.2, 0.72, -41.1]);
}

export function addBigThunder(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addThunderRocks(put);
    addThunderTrack(put);
    addStation(pieces);
    addBones(put);
    addCreek(put);
    addTown(pieces);
}

// Where the rocks and houses stand, which nobody walks through.
export function thunderFootprints(): readonly Flat[] {
    const block = (at: Parameters<typeof placed>[0], wide: number, deep: number) =>
        placed(at, [
            [-wide / 2, -deep / 2],
            [wide / 2, -deep / 2],
            [wide / 2, deep / 2],
            [-wide / 2, deep / 2],
        ]);
    const [sin, cos] = [Math.sin(STATION.turn), Math.cos(STATION.turn)];
    return [
        ...thunderRockFootprints(),
        ...RAINBOW_RIDGE.map(({ x, z, wide }) => block({ x, z, turn: 0 }, HOUSE_DEPTH, wide)),
        block({ x: -9.2, z: -41.1, turn: 0 }, 0.5, 0.5),
        ...CABINS.map(([x, z]) =>
            block(
                {
                    x: STATION.x + x * cos + z * sin,
                    z: STATION.z - x * sin + z * cos,
                    turn: STATION.turn,
                },
                0.42,
                0.34,
            ),
        ),
    ];
}

// The open sheds over the loading tracks.
export const stationRoofs = (): readonly Flat[] => [
    placed(STATION, [
        [-1.25, -0.45],
        [1.25, -0.45],
        [1.25, 1.25],
        [-1.25, 1.25],
    ]),
];
