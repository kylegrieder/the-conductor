import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three';

import { addBox, addPipe } from './boxes';
import { around, type Pieces, type Put } from './pieces';
import { addParasol, addSlideTower } from './pool-deck';
import { prism } from './shapes';
import { addTimber } from './timber';

const TILES: Readonly<Record<string, string>> = {
    b: '#3f8fd6',
    c: '#4fc3da',
    w: '#eef0ec',
    y: '#e9b949',
    n: '#2f5fa8',
};
const SPLASH_PAD = ['bccb', 'ccbw', 'bcyb', 'wbcb', 'bnnb', 'bnny', 'wbbw', 'bwyb', 'cbyc', 'bcbb'];
// The sun umbrellas, in groups beside the pool as the aerial photograph has them.
const CORAL_SHADES = [
    ...[-55.6, -55.3].flatMap((x) => [32, 32.3, 33.5, 33.9].map((z) => [x, z] as const)),
    ...[-54.1, -53.8].flatMap((x) =>
        [31.9, 32.2, 32.6, 33, 33.6, 34, 35.3].map((z) => [x, z] as const),
    ),
    ...([
        [-55.2, 26.9],
        [-55, 26.7],
        [-55.6, 27.7],
        [-54.3, 29.6],
        [-53.9, 29.6],
        [-54.1, 30.1],
        [-54.3, 30.5],
        [-53.9, 30.5],
    ] as const),
] as const;

// Flat white slabs on posts, over the bar and over the round hot tub.
export const POOL_CANOPIES = [
    { x: [-55.62, -54.98], z: [29.22, 30.78], high: 0.36 },
    { x: [-55.6, -53.72], z: [31.1, 31.58], high: 0.42 },
] as const;

function addCanopies(put: Put, floor: number): void {
    for (const { x, z, high } of POOL_CANOPIES) {
        addBox(put, '#dcdedb', x, [floor + high, floor + high + 0.05], z);
        for (const px of [x[0] + 0.08, (x[0] + x[1]) / 2, x[1] - 0.08])
            for (const pz of [z[0] + 0.07, z[1] - 0.07])
                addBox(
                    put,
                    '#f0f0ec',
                    [px - 0.02, px + 0.02],
                    [floor, floor + high],
                    [pz - 0.02, pz + 0.02],
                );
    }
    addBox(put, '#8a8d8c', [-55.55, -55.4], [floor, floor + 0.3], [29.4, 30.6]);
    put(new CylinderGeometry(0.2, 0.2, 0.07, 14), '#e8e6de', [-54, floor + 0.035, 31.34]);
    put(new CylinderGeometry(0.16, 0.16, 0.02, 14), '#49a8bc', [-54, floor + 0.08, 31.34]);
}

type Blob = readonly [x: number, z: number, radius: number, colour: string];
function addBlobs(put: Put, top: number, blobs: readonly Blob[]): void {
    for (const [x, z, radius, colour] of blobs)
        put(new CylinderGeometry(radius, radius, 0.012, 9), colour, [x, top + 0.006, z]);
}

// The seabed of Nemo's splash pad, painted afresh in 2026, below the slide.
const SEABED = [
    [-55.72, 34.25],
    [-55.05, 34.3],
    [-54.74, 34.85],
    [-54.82, 35.4],
    [-55.12, 35.72],
    [-55.6, 35.7],
] as const;

function addSeabed(put: Put, floor: number): void {
    put(prism(SEABED, [floor, floor + 0.012]), '#4a9fdc', [0, 0, 0]);
    addBlobs(put, floor + 0.012, [
        [-55.3, 34.85, 0.17, '#e89a5a'],
        [-55.55, 34.5, 0.1, '#8cc8e8'],
        [-55.1, 34.55, 0.1, '#e0707a'],
        [-54.95, 34.95, 0.09, '#6abfa8'],
        [-55.5, 35.2, 0.1, '#e0707a'],
        [-55.1, 35.3, 0.12, '#8cc8e8'],
        [-55.4, 35.5, 0.08, '#e8c878'],
    ]);
}

// The court of the short films, with round spots in primary colours on pale blue.
function addShortsCourt(put: Put, floor: number): void {
    addBox(put, '#cfe2ea', [-54.62, -53.7], [floor, floor + 0.012], [29.45, 30.55]);
    addBlobs(put, floor + 0.012, [
        [-54.42, 29.85, 0.13, '#3f78c0'],
        [-54, 29.85, 0.1, '#d8505a'],
        [-54.4, 30.3, 0.09, '#e6b83e'],
        [-53.88, 30.28, 0.13, '#3f78c0'],
    ]);
}

// The flume heads south-east, loops round to the west and crosses below itself.
const FLUME = [
    [0.2, 0],
    [0.55, 0.05],
    [0.8, 0.22],
    [1, 0.45],
    [1.22, 0.56],
    [1.47, 0.45],
    [1.56, 0.2],
    [1.45, -0.06],
    [1.2, -0.16],
    [0.97, 0],
    [0.82, 0.3],
    [0.72, 0.55],
    [0.66, 0.78],
] as const;

// Crush looks out from the roof of the slide's tower, which a blue stair climbs.
function addCrushSlide(pieces: Pieces, floor: number): void {
    const [x, z, height] = [-55.5, 36.1, 0.85];
    addSlideTower(pieces, {
        ...{ x, z, turn: Math.PI / 2, base: floor, height },
        colours: [],
        frame: '#3a8fce',
        roof: '#52b8b4',
    });
    const put = pieces.group(x, z, 1, { base: floor });
    put(new SphereGeometry(0.13, 8, 5).scale(1.2, 0.6, 1), '#7a6a44', [0, height + 0.5, 0]);
    put(new SphereGeometry(0.055, 6, 4), '#7fae6a', [0.02, height + 0.53, -0.16]);
    const flume = FLUME.map(
        ([across, out], i) => [across, height + 0.06 - i * 0.066, out] as const,
    );
    addPipe(put, '#4fbdb8', flume, 0.06, 7);
    for (const [across, up, out] of [2, 4, 6, 8].flatMap((i) => (flume[i] ? [flume[i]] : [])))
        addBox(
            put,
            '#3a8fce',
            [across - 0.012, across + 0.012],
            [0, up],
            [out - 0.012, out + 0.012],
        );
    addTimber(put, '#3a8fce', [0.1, height * 0.7, -0.22], [0.3, 0.03, -0.42], 0.16, 0.03);
}

const PALMS = [
    [-53.4, 31.8],
    [-53.4, 33.3],
    [-53.4, 34.6],
    [-55.75, 33.1],
] as const;

function addPalms(put: Put, floor: number): void {
    for (const [x, z] of PALMS) {
        put(new CylinderGeometry(0.014, 0.022, 0.55, 5, 1, true), '#8a765c', [x, floor + 0.275, z]);
        around(7, (angle) => {
            const at = [
                x + Math.sin(angle) * 0.1,
                floor + 0.55,
                z + Math.cos(angle) * 0.1,
            ] as const;
            put(new ConeGeometry(0.035, 0.24, 3), '#5f8240', at, (frond) => {
                frond.rotation.set(Math.cos(angle) * 1.75, 0, -Math.sin(angle) * 1.75);
            });
        });
    }
}

// The planting between the deck and the towers, and round the foot of the slide
const SHRUBS = [
    ...[29.7, 30.2, 30.7, 31.8, 32.4, 32.9, 33.5, 34.1, 34.7, 35.2, 35.7].map(
        (z, i) => [-53.4, z, 0.14 + (i % 3) * 0.03] as const,
    ),
    [-54.75, 35.6, 0.2],
    [-54.35, 35.65, 0.16],
    ...[-55.6, -55.2, -54.5, -54.1, -53.7].map((x, i) => [x, 36.9, 0.17 + (i % 2) * 0.05] as const),
] as const;

function addShrubs(put: Put, floor: number): void {
    SHRUBS.forEach(([x, z, size], i) =>
        put(new IcosahedronGeometry(size), i % 2 ? '#5d7a42' : '#4c6a3a', [
            x,
            floor + size * 0.6,
            z,
        ]),
    );
}

// The pool deck as it was refurbished in 2026, by its own floor and that of the lower roof.
export function addPixelPool(pieces: Pieces, floor: number, lower: number): void {
    const put = pieces.group(0, 0);
    put(new CylinderGeometry(0.72, 0.72, 0.4, 8), '#d9d2c2', [-54.2, floor + 0.2, 28.05]);
    put(new CylinderGeometry(0.34, 0.82, 0.16, 8), '#6f6c69', [-54.2, floor + 0.48, 28.05]);
    put(new CylinderGeometry(0.1, 0.34, 0.08, 8), '#b9c3c8', [-54.2, floor + 0.6, 28.05]);
    addCanopies(put, floor);
    addBox(put, '#f0ece2', [-54.98, -54.28], [floor, floor + 0.02], [31.95, 33.7]);
    addBox(put, '#49b2cc', [-54.88, -54.38], [floor, floor + 0.03], [32.05, 33.6]);
    SPLASH_PAD.forEach((row, j) =>
        [...row].forEach((tile, i) => {
            const [west, north] = [-53.1 + i * 0.3, 26.5 + j * 0.3];
            const span = [lower, lower + 0.012] as const;
            addBox(put, TILES[tile] ?? '#eef0ec', [west, west + 0.3], span, [north, north + 0.3]);
        }),
    );
    addSeabed(put, floor);
    addShortsCourt(put, floor);
    addCrushSlide(pieces, floor);
    addPalms(put, floor);
    addShrubs(put, floor);
    // Murals on the wall beside the garage
    ['#5ab0c4', '#e0a050', '#4f88c0'].forEach((colour, i) => {
        const z = 32 + i * 0.75;
        addBox(put, colour, [-55.89, -55.86], [floor, floor + 0.2], [z, z + 0.5]);
    });
    // The lamp and its yellow ball, on the lawn below the towers
    addBox(put, '#5d6148', [-52.6, -51.75], [lower, lower + 0.02], [30.3, 31.1]);
    put(new SphereGeometry(0.12, 10, 8), '#e2b33a', [-52.2, lower + 0.12, 30.7]);
    CORAL_SHADES.forEach(([x, z]) => addParasol(put, x, z, '#d9525e', floor));
}
