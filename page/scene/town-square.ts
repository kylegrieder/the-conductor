import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, SphereGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { addBox } from './boxes';
import { RISE } from './embankment';
import { addBlockHouse } from './flat-roofs';
import { circle, contains, ring, ringCentre } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band, slopes } from './shapes';

type Brush = CanvasRenderingContext2D;
type Spot = readonly [x: number, z: number];

// The road round the square, the brick island inside it, and the ring of stone round its flagpole.
const ROAD: Flat = [
    -0.2, -16.5, -0.38, -15.62, -0.94, -15.24, -2.1, -15.15, -3.3, -15.5, -3.7, -15.62, -4.3,
    -15.66, -4.3, -15.4, -3.3, -15.33, -2.84, -14.9, -2.6, -14.2, -2.58, -13.2, -2.4, -12.3, -1.95,
    -11.7, -1.2, -11.35, 0.4, -11.28, 1.7, -11.35, 2.5, -11.75, 3.05, -12.5, 3.28, -13.3, 3.1,
    -14.1, 2.9, -14.55, 3.2, -15.1, 3.9, -15.42, 4.4, -15.45, 4.4, -15.85, 3.4, -15.75, 2.5, -15.4,
    1.8, -15.35, 1.3, -15.6, 0.94, -16.1, 0.94, -16.5,
];
const ISLAND: Flat = [
    0.4, -15.58, 0.1, -15.3, -0.9, -14.35, -1.55, -13.55, -1.62, -13, -1.3, -12.45, -0.6, -12.2,
    0.4, -12.16, 1.5, -12.2, 2.1, -12.45, 2.42, -13, 2.32, -13.6, 1.75, -14.35, 0.7, -15.3,
];
const MIDDLE = { x: 0.35, z: -13.6 } as const;
// Where the map has each bed, whose hedges stand round flowers in the colours of the season.
const BEDS: readonly { readonly outline: Flat; readonly flowers: string }[] = [
    {
        outline: [
            0.6, -14.3, 0.6, -14.7, 0.9, -14.8, 1.3, -14.4, 1.3, -14.2, 1.75, -13.95, 1.9, -13.65,
            1.35, -13.6, 1, -13.8, 0.75, -14.15,
        ],
        flowers: '#c98a4a',
    },
    {
        outline: [
            -0.3, -13.7, -0.6, -13.6, -1.1, -13.7, -1, -13.95, -0.5, -14.25, -0.1, -14.8, 0.15,
            -14.7, 0.15, -14.35, -0.2, -14.1,
        ],
        flowers: '#c98a4a',
    },
    {
        outline: [0.65, -12.85, 1.55, -12.72, 1.55, -12.95, 1.45, -13.1, 0.95, -13.2],
        flowers: '#d9c0c8',
    },
    {
        outline: [-0.85, -12.72, -0.75, -13.1, -0.3, -13.22, 0.05, -12.95, 0.05, -12.8],
        flowers: '#d9c0c8',
    },
    { outline: circle(MIDDLE.x, MIDDLE.z, 0.24), flowers: '#e6dfd0' },
    { outline: circle(0.4, -15.05, 0.22), flowers: '#e9c95c' },
    { outline: [-0.5, -11.02, 0.1, -11.02, 0.1, -10.84, -0.5, -10.84], flowers: '#57803f' },
    { outline: [0.68, -11.02, 1.28, -11.02, 1.28, -10.84, 0.68, -10.84], flowers: '#57803f' },
];

// The terrace behind the station, and the steps that come down round both its ends.
const TERRACE: readonly Spot[] = [
    [-1.68, -10.3],
    [-1.42, -10.55],
    [-0.95, -10.72],
    [1.72, -10.72],
    [2.2, -10.55],
    [2.46, -10.3],
];
const STAIRS: readonly (readonly Spot[])[] = [
    [
        [-2, -10.25],
        [-1.9, -10.45],
        [-1.66, -10.68],
        [-1.34, -10.86],
        [-0.98, -10.94],
    ],
    [
        [2.8, -10.25],
        [2.7, -10.45],
        [2.46, -10.68],
        [2.14, -10.86],
        [1.78, -10.94],
    ],
];
const WAY_UP = { x: [0.14, 0.64], z: [-11.16, -10.72] } as const;

export const onSquareIsland = (x: number, z: number): boolean => contains(ring(ISLAND), x, z);

function fill(brush: Brush, outline: Flat, colour: string): void {
    brush.beginPath();
    for (const { x, y } of ring(outline)) brush.lineTo(x, y);
    brush.closePath();
    brush.fillStyle = colour;
    brush.fill();
}

const CURB = '#d3c8b8';

// Under the rails, which run along the edge of the island.
export function paintSquareRoad(brush: Brush, asphalt: string): void {
    fill(brush, ROAD, asphalt);
    brush.lineWidth = 0.05;
    brush.strokeStyle = CURB;
    brush.stroke();
}

// Over the lawns that the map puts on the island and round the station.
export function paintSquareIsland(brush: Brush): void {
    fill(brush, ISLAND, '#a26d60');
    brush.lineWidth = 0.05;
    brush.strokeStyle = CURB;
    brush.stroke();
    for (const [radius, colour] of [
        [0.66, '#c2b3a6'],
        [0.62, '#84808a'],
    ] as const)
        fill(brush, circle(MIDDLE.x, MIDDLE.z, radius), colour);
    fill(brush, [-2.3, -11.1, 3.1, -11.1, 3.1, -10.3, -2.3, -10.3], '#a26d60');
    for (const { outline, flowers } of BEDS) fill(brush, outline, flowers);
}

const HEDGE = '#3f6430';

function addHedge(put: Put, line: readonly Spot[], base: number): void {
    const edge = (side: number, y: number) =>
        line.map(([x, z], i) => {
            const [[ax, az], [bx, bz]] = [line[i - 1] ?? [x, z], line[i + 1] ?? [x, z]];
            const long = Math.hypot(bx - ax, bz - az) || 1;
            return [x - ((bz - az) / long) * side, y, z + ((bx - ax) / long) * side];
        });
    const [low, high] = [base, base + 0.07];
    put(band(edge(0.035, low), edge(0.03, high)), HEDGE, [0, 0, 0]);
    put(band(edge(0.03, high), edge(-0.03, high)), '#4f7a3c', [0, 0, 0]);
    put(band(edge(-0.03, high), edge(-0.035, low)), HEDGE, [0, 0, 0]);
}

function addBeds(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { outline } of BEDS) {
        const line = ring(outline).map(({ x, y }): Spot => [x, y]);
        const middle = ringCentre(ring(outline));
        const inset = line.map(([x, z]): Spot => [
            x + (middle.x - x) * 0.08,
            z + (middle.y - z) * 0.08,
        ]);
        addHedge(put, [...inset, ...inset.slice(0, 2)], 0);
    }
}

function addSteps(put: Put): void {
    const stone = '#a9a49c';
    for (const line of STAIRS) {
        const curve = new CatmullRomCurve3(line.map(([x, z]) => new Vector3(x, 0, z)));
        const count = 9;
        for (let i = 0; i < count; i++) {
            const { x, z } = curve.getPointAt((i + 0.5) / count);
            const ahead = curve.getTangentAt((i + 0.5) / count);
            const high = (RISE * (count - i)) / (count + 1);
            put(new BoxGeometry(0.3, high, 0.16), stone, [x, high / 2, z], (step) => {
                step.rotation.y = Math.atan2(ahead.x, ahead.z);
            });
        }
        const outer = line.map(([x, z]): Spot => [x + (x < 0.4 ? -0.2 : 0.2), z - 0.1]);
        addHedge(put, outer, 0.02);
    }
    const { x, z } = WAY_UP;
    for (let i = 0; i < 6; i++) {
        const long = (z[1] - z[0]) / 6;
        const high = (RISE * (i + 1)) / 7;
        addBox(put, stone, x, [0, high], [z[0] + i * long, z[0] + (i + 1) * long]);
    }
}

function addStationTerrace(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBlockHouse(put, {
        ...{ outline: TERRACE, high: RISE, wall: '#b3a79b', roof: '#a26d60', rim: '#cfc6b8' },
    });
    addHedge(put, TERRACE.slice(0, 3), RISE);
    addHedge(put, TERRACE.slice(3), RISE);
    addSteps(put);
}

// The cart that sells popcorn under a red roof at the south-west of the island.
function addCart(put: Put): void {
    addBox(put, '#b3323a', [-0.09, 0.09], [0.04, 0.14], [-0.06, 0.06]);
    addBox(put, '#e9dfc4', [-0.08, 0.08], [0.14, 0.24], [-0.05, 0.05]);
    put(slopes(0.24, 0.07, 0.18, 0.3), '#c23a3f', [0, 0.27, 0]);
}

// The mansard roof and the square tower of City Hall, above the front that faces the square.
function addCityHall(pieces: Pieces): void {
    const [slate, trim, brick] = ['#6f6460', '#e8d6a8', '#a8685f'];
    const put = pieces.group(-3.9, -12.65);
    addBox(put, brick, [-0.6, 0.6], [0.5, 1], [-0.72, 0.72]);
    addBox(put, trim, [-0.64, 0.64], [1, 1.05], [-0.76, 0.76]);
    put(slopes(1.24, 0.26, 1.48, 0.82), slate, [0, 1.18, 0]);
    addBox(put, '#b9b2a6', [-0.5, 0.5], [1.31, 1.325], [-0.6, 0.6]);
    const tower = pieces.group(-3.42, -12.65);
    addBox(tower, brick, [-0.2, 0.2], [0.9, 1.5], [-0.2, 0.2]);
    addBox(tower, trim, [-0.24, 0.24], [1.5, 1.55], [-0.24, 0.24]);
    addBox(tower, '#33404a', [0.19, 0.205], [1.18, 1.4], [-0.08, 0.08]);
    tower(slopes(0.46, 0.34, 0.46, 0.6), slate, [0, 1.72, 0]);
    addBox(tower, trim, [-0.15, 0.15], [1.89, 1.91], [-0.15, 0.15]);
    around(4, (angle) => {
        const spot = [Math.sin(angle) * 0.13, 1.95, Math.cos(angle) * 0.13] as const;
        tower(new BoxGeometry(0.28, 0.06, 0.008), '#3a3634', spot, (rail) => {
            rail.rotation.y = angle;
        });
    });
    for (const z of [-0.45, 0.45]) {
        addBox(put, trim, [0.52, 0.64], [1.06, 1.26], [z - 0.09, z + 0.09]);
        addBox(put, '#33404a', [0.63, 0.65], [1.09, 1.22], [z - 0.05, z + 0.05]);
    }
}

// The open trellises round the two white halls behind the shops.
const TRELLISES: readonly (readonly [west: number, north: number, east: number, south: number])[] =
    [
        [5.24, -21.05, 5.8, -18.75],
        [3.85, -18.75, 5.8, -18.45],
        [3.75, -18.45, 4.15, -17],
    ];

function addTrellises(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    const wood = '#b98f68';
    for (const [west, north, east, south] of TRELLISES) {
        const [wide, deep] = [east - west, south - north];
        const isLong = deep > wide;
        for (const edge of [0.03, 0.97]) {
            if (isLong)
                addBox(
                    put,
                    wood,
                    [west + wide * edge - 0.02, west + wide * edge + 0.02],
                    [0.36, 0.4],
                    [north, south],
                );
            else
                addBox(
                    put,
                    wood,
                    [west, east],
                    [0.36, 0.4],
                    [north + deep * edge - 0.02, north + deep * edge + 0.02],
                );
        }
        const count = Math.round((isLong ? deep : wide) / 0.22);
        for (let i = 0; i <= count; i++) {
            const share = i / count;
            if (isLong)
                addBox(
                    put,
                    wood,
                    [west, east],
                    [0.4, 0.43],
                    [north + deep * share - 0.025, north + deep * share + 0.025],
                );
            else
                addBox(
                    put,
                    wood,
                    [west + wide * share - 0.025, west + wide * share + 0.025],
                    [0.4, 0.43],
                    [north, south],
                );
        }
        for (const [x, z] of [
            [west, north],
            [east, north],
            [west, south],
            [east, south],
        ] as const)
            addBox(put, wood, [x - 0.025, x + 0.025], [0, 0.4], [z - 0.025, z + 0.025]);
    }
}

export function addTownSquare(pieces: Pieces): void {
    addTrellises(pieces);
    addBeds(pieces);
    addStationTerrace(pieces);
    addCart(pieces.group(-1.1, -12.95));
    addCityHall(pieces);
    // The bollard lights of stone at the ends of the two great beds
    const put = pieces.group(0, 0);
    for (const [x, z] of [
        [-1.22, -13.72],
        [1.98, -13.72],
    ] as const) {
        put(new CylinderGeometry(0.09, 0.1, 0.05, 12), '#cfc6b8', [x, 0.025, z]);
        put(new SphereGeometry(0.06, 8, 5), '#5f8a45', [x, 0.07, z]);
    }
}

// What guests walk round, though trees grow in it.
export const SQUARE_BEDS: readonly Flat[] = [
    ...BEDS.map(({ outline }) => outline),
    TERRACE.flat(),
    ...STAIRS.map((line) => [
        ...line.flatMap(([x, z]) => [x + (x < 0.4 ? -0.2 : 0.2), z - 0.1]),
        ...line.toReversed().flatMap(([x, z]) => [x + (x < 0.4 ? 0.2 : -0.2), z + 0.1]),
    ]),
];

// The trees of the square and of the station's lawn, which public aerial photographs show.
export const SQUARE_TREES: readonly (readonly [x: number, z: number, size: number])[] = [
    [-0.73, -13.72, 0.93],
    [-0.4, -12.95, 0.81],
    [1.32, -13.72, 0.89],
    [1.05, -12.95, 0.83],
    [-1.72, -11.44, 0.96],
    [2.3, -11.4, 0.89],
    [3.6, -14.2, 0.8],
    [3.4, -12.15, 0.93],
    [3.45, -10.9, 0.89],
    [-2.72, -11.98, 0.78],
    [-3.12, -10.9, 0.67],
    [-3.12, -14.15, 0.93],
    [-2.15, -15.4, 0.31],
    [-1, -10.45, 0.67],
    [1.6, -10.45, 0.59],
    [-1.85, -8, 0.93],
    [2.6, -8, 0.85],
];
// Great trees behind the shops on the east side of the street.
export const BACKSTAGE_TREES: typeof SQUARE_TREES = [
    [3.62, -20.5, 1.1],
    [5.5, -16.75, 1.3],
    [7.1, -19, 1.5],
];
export const inTownSquare = (x: number, z: number): boolean =>
    x > -3.65 && x < 4.1 && z > -15.6 && z < -9.9;
