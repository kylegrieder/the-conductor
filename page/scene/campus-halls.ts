import { CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import type { Pieces } from './pieces';
import { addUmbrella } from './umbrellas';

const [PALE, TAN, PLUM] = ['#d5d5d0', '#c8ac88', '#8e2f3a'];

const BLOCKS: readonly Block[] = [
    // The test kitchen: a tall pale box over a long glass front
    {
        outline: rectangle([9.72, 13.38], [23.6, 25.02]),
        high: 1.4,
        wall: PALE,
        roof: '#9c968c',
        rim: '#e6e6e2',
    },
    {
        outline: rectangle([9.96, 14.06], [24.96, 26.28]),
        high: 0.62,
        wall: '#c9c9c4',
        roof: TAN,
        rim: '#e6e6e2',
    },
    { outline: rectangle([13.36, 13.9], [24.38, 24.98]), high: 0.62, wall: PALE, roof: TAN },
    { outline: rectangle([9.3, 11.3], [23.12, 23.62]), high: 0.5, wall: '#b9b7b0', roof: TAN },
    // The brick hall with the small green dome
    {
        outline: [
            [8.32, 24.69],
            [9.07, 25.52],
            [7.66, 26.8],
            [6.9, 25.98],
        ],
        high: 0.72,
        wall: '#a08474',
        roof: '#e2dfd8',
        windows: WALL.brick,
        rim: '#b98a6a',
    },
    // The restrooms south of the court
    {
        outline: [
            [6.94, 32.1],
            [9.67, 32.08],
            [9.67, 33.18],
            [7.7, 33.18],
            [7.68, 32.62],
            [6.94, 32.62],
        ],
        high: 0.5,
        wall: '#c9c0ae',
        roof: '#8e949a',
        rim: '#d9d3c4',
    },
    // Stalls along the avenue
    {
        outline: [
            [8.17, 28.76],
            [7.96, 28.5],
            [8.11, 28.38],
            [8.32, 28.65],
        ],
        high: 0.27,
        wall: '#e9e6de',
        roof: '#f1efe9',
    },
    {
        outline: [
            [8.98, 27.39],
            [9.3, 27.12],
            [9.19, 27],
            [8.87, 27.27],
        ],
        high: 0.26,
        wall: '#dfe1e0',
        roof: '#eceeee',
        rim: PLUM,
    },
    {
        outline: [
            [18.27, 21.99],
            [18.43, 22.13],
            [18.54, 22.02],
            [18.38, 21.88],
        ],
        high: 0.26,
        wall: '#7a5a48',
        roof: '#c9a24a',
    },
];

const UMBRELLAS: readonly (readonly [x: number, z: number, colour: string])[] = [
    ...[10.35, 10.72, 11.09].flatMap((x) => [26.62, 26.95].map((z) => [x, z, PLUM] as const)),
    ...[12.85, 13.22, 13.59, 13.96].flatMap((x) => [26.6, 26.92].map((z) => [x, z, PLUM] as const)),
    [7.86, 28.78, '#d9862e'],
    [8.42, 28.92, '#d9862e'],
];

export function addCampusHalls(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const block of BLOCKS) addBlockHouse(put, block);
    // Dark glass between pale piers along the front of the test kitchen
    addBox(put, '#39454c', [10.05, 13.97], [0.04, 0.46], [26.2, 26.295]);
    for (let x = 10; x < 14.1; x += 0.5)
        addBox(put, '#e6e6e2', [x - 0.03, x + 0.03], [0, 0.6], [26.19, 26.32]);
    addBox(put, '#e6e6e2', [11.55, 12.5], [0.44, 0.52], [26.2, 26.5]);
    for (const x of [11.6, 12.45])
        addBox(put, '#e6e6e2', [x - 0.02, x + 0.02], [0, 0.46], [26.45, 26.49]);
    for (const [x, wide, y] of [
        [10.6, 0.55, 1.12],
        [12.1, 0.7, 1.12],
        [11.4, 0.3, 0.84],
    ] as const) {
        addBox(put, '#c4c4be', [x - wide, x + wide], [y - 0.13, y + 0.13], [25, 25.04]);
    }
    for (const [x, z] of [
        [10.3, 24.1],
        [11.3, 24.3],
        [12.3, 24.2],
        [12.9, 24.6],
    ] as const) {
        addBox(put, '#aeb2b0', [x - 0.24, x + 0.24], [1.39, 1.53], [z - 0.15, z + 0.15]);
    }
    put(new CylinderGeometry(0.17, 0.18, 0.12, 12), '#d9d3c4', [8.12, 0.76, 26.04]);
    put(new SphereGeometry(0.165, 12, 5, 0, 7, 0, Math.PI / 2), '#6fb59f', [8.12, 0.82, 26.04]);
    for (const [x, z, colour] of UMBRELLAS) addUmbrella(put, x, z, colour, 0.16);
}

export const hallFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    flatOf(rectangle([9.96, 14.06], [26.2, 26.33])),
    ...[11.6, 12.45].map((x) => flatOf(rectangle([x - 0.03, x + 0.03], [26.44, 26.5]))),
    ...UMBRELLAS.map(([x, z]) => flatOf(rectangle([x - 0.08, x + 0.08], [z - 0.08, z + 0.08]))),
];
export const hallRoofs = (): readonly Flat[] => [
    flatOf(rectangle([11.55, 12.5], [26.2, 26.5])),
    ...UMBRELLAS.map(([x, z]) => flatOf(rectangle([x - 0.16, x + 0.16], [z - 0.16, z + 0.16]))),
];
