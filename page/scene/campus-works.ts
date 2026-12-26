import type { Flat } from '../map/types';
import { addBox, rectangle, type Span } from './boxes';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import type { Pieces, Put } from './pieces';
import { addTimber } from './timber';

const [TAN, WHITE, GREY, SCRIM] = ['#d8cdb5', '#e4e4e2', '#9ca0a4', '#2b2e31'];

// The unfinished ride buildings south of headquarters, as plain as they stand today.
const BLOCKS: readonly Block[] = [
    {
        outline: [
            [19.4, 34.5],
            [22.62, 34.48],
            [22.64, 45.1],
            [20.7, 45.1],
            [20.7, 40.2],
            [17.4, 40.2],
            [17.4, 37.2],
            [19.4, 37.2],
        ],
        high: 1.5,
        wall: TAN,
        roof: '#e6dcc2',
        rim: '#c4b99e',
    },
    {
        outline: rectangle([14.86, 20.78], [40.18, 45.2]),
        high: 2.1,
        wall: GREY,
        roof: '#d3dade',
        rim: WHITE,
    },
    {
        outline: rectangle([14.86, 17.42], [37.2, 40.22]),
        high: 1.2,
        wall: GREY,
        roof: '#bcc3c6',
        rim: WHITE,
    },
    {
        outline: rectangle([13.98, 14.88], [36.8, 41.5]),
        high: 0.7,
        wall: '#b4b8ba',
        roof: '#e2e8ea',
        rim: WHITE,
    },
];

export const LATTICE = {
    west: 12,
    east: 19.36,
    north: 34.44,
    south: 37.16,
    top: 1.5,
    deep: 0.16,
} as const;
const COLUMNS = [12, 13.23, 14.45, 15.68, 16.9, 18.13, 19.32];
const ROWS = [34.46, 35.8, 37.14];

// White trusses on their columns, open to the sky and to the ground below.
function addLattice(put: Put): void {
    const { top, deep } = LATTICE;
    const low = top - deep;
    for (const x of COLUMNS) {
        for (const z of ROWS) {
            if (x < 13 && z > 36) continue;
            addBox(put, WHITE, [x - 0.03, x + 0.03], [0, top], [z - 0.03, z + 0.03]);
        }
    }
    ROWS.forEach((z, row) => {
        const from = row === 2 ? 13.23 : LATTICE.west;
        for (const y of [low, top]) addTimber(put, WHITE, [from, y, z], [19.38, y, z], 0.035);
        const count = Math.round((19.32 - from) / 0.306);
        for (let i = 0; i < count; i++) {
            const [a, b] = [from + i * 0.306, from + (i + 1) * 0.306];
            addTimber(put, WHITE, [a, i % 2 ? top : low, z], [b, i % 2 ? low : top, z], 0.018);
        }
    });
    for (let x = 12; x < 19.4; x += 0.4075) {
        const end = x < 13.2 ? ROWS[1] : ROWS[2];
        addTimber(put, WHITE, [x, top, 34.46], [x, top, end ?? 37.14], 0.026);
    }
    for (const x of COLUMNS) {
        const end = x < 13 ? ROWS[1] : ROWS[2];
        addTimber(put, WHITE, [x, low, 34.46], [x, low, end ?? 37.14], 0.03);
    }
}

function addScrim(put: Put): void {
    const skin = (across: Span, high: Span, along: Span) => addBox(put, SCRIM, across, high, along);
    skin([14.83, 14.87], [1.25, 1.95], [40.3, 45.1]);
    skin([14.95, 20.7], [1.4, 1.95], [45.19, 45.225]);
    skin([20.77, 20.81], [1.52, 1.95], [40.3, 45.1]);
    skin([14.95, 17.3], [1.35, 1.95], [40.165, 40.21]);
    skin([22.61, 22.66], [0.75, 1.35], [34.7, 44.9]);
    for (let i = 0; i < 5; i++) {
        addBox(put, '#b5623c', [14.82, 14.87], [0.76, 1.18], [40.5 + i * 0.95, 41.1 + i * 0.95]);
    }
    // Air units in rows on the southern roof, and frames for more
    for (let row = 0; row < 6; row++) {
        for (const x of [15.4, 16.2, 17, 19.4, 20.1]) {
            addBox(
                put,
                '#efeee6',
                [x - 0.24, x + 0.24],
                [2.09, 2.2],
                [40.9 + row * 0.72, 41.12 + row * 0.72],
            );
        }
    }
    for (const [x, z] of [
        [20.4, 36],
        [21.6, 38.4],
        [18.6, 38.6],
        [21.7, 42.6],
    ] as const) {
        for (const [dx, dz] of [
            [-0.35, -0.2],
            [0.35, -0.2],
            [-0.35, 0.2],
            [0.35, 0.2],
        ] as const) {
            addBox(
                put,
                WHITE,
                [x + dx - 0.012, x + dx + 0.012],
                [1.49, 1.68],
                [z + dz - 0.012, z + dz + 0.012],
            );
        }
        for (const dz of [-0.2, 0.2])
            addTimber(put, WHITE, [x - 0.36, 1.68, z + dz], [x + 0.36, 1.68, z + dz], 0.024);
        for (const dx of [-0.35, 0.35])
            addTimber(put, WHITE, [x + dx, 1.68, z - 0.2], [x + dx, 1.68, z + 0.2], 0.024);
    }
}

export function addCampusWorks(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const block of BLOCKS) addBlockHouse(put, block);
    addLattice(put);
    addScrim(put);
    // White site huts on the bare ground
    for (const [x, z, turn] of [
        [15.9, 30.7, -0.72],
        [16.9, 31.6, -0.72],
    ] as const) {
        const hut = pieces.group(x, z, 1, { turn });
        addBox(hut, '#e8e8e4', [-0.68, 0.68], [0, 0.27], [-0.17, 0.17]);
        addBox(hut, '#c9ccca', [-0.7, 0.7], [0.27, 0.285], [-0.19, 0.19]);
    }
}

export const worksFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    [11.95, 34.4, 19.4, 34.4, 19.4, 37.2, 13.15, 37.2, 13.15, 35.88, 11.95, 35.88],
    flatOf([
        [15.3, 30.05],
        [16.52, 31.12],
        [16.28, 31.38],
        [15.06, 30.32],
    ]),
    flatOf([
        [16.3, 30.95],
        [17.52, 32.02],
        [17.28, 32.28],
        [16.06, 31.22],
    ]),
];
