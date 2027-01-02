import { BoxGeometry } from 'three';

import type { Pieces, Put } from './pieces';
import { band } from './shapes';
import { addTimber, type Line, type Point } from './timber';

// How high the roofs of Runaway Railway's hall and of the shops' halls are drawn.
const [HALL, SHOPS] = [1.75, 0.9];
const [PALE, GREY] = ['#c9cac4', '#8f9290'];

// The air ducts and machines on the hall, by the height survey.
const DUCTS: readonly (readonly [x: number, z: number, wide: number, deep: number])[] = [
    [-4.7, -76.2, 0.22, 1.5],
    [-3.6, -77, 0.5, 0.24],
    [-2.5, -76.35, 0.36, 1.3],
    [-2.7, -77.05, 1, 0.24],
    [-0.6, -76.35, 0.36, 1.3],
    [-0.7, -77.05, 0.9, 0.24],
    [1.25, -76.35, 0.4, 1.3],
    [1.3, -77.05, 1.3, 0.24],
    [4.8, -76.35, 0.4, 1.3],
    [4.9, -77.05, 1.6, 0.24],
    [6.4, -76.35, 0.36, 1.3],
    [7.6, -77.05, 0.9, 0.2],
    [8.4, -76.2, 0.34, 1.5],
    [9.5, -76.6, 1.1, 0.2],
    [9.5, -76, 1.1, 0.2],
    [10.1, -75, 0.3, 1.3],
    [-3.6, -74.7, 0.5, 0.34],
    [-1.8, -74.7, 0.8, 0.3],
    [0.3, -74.7, 0.6, 0.34],
    [1.5, -74.7, 0.6, 0.34],
    [2.4, -74.5, 0.7, 0.2],
    [5.9, -74.7, 0.3, 0.4],
    [6.8, -74.7, 0.34, 0.5],
    [8.1, -74.6, 0.3, 0.9],
];
// Grey sunken bays along its northern edge.
const BAYS = [-4.2, -1.9, 0.5, 2.7, 5, 7.3, 9.4] as const;

// The backs of false fronts, which cross the roofs behind the shops in broken lines.
const FALSE_FRONTS: readonly {
    readonly colour: string;
    readonly tall: number;
    readonly line: readonly (readonly [x: number, z: number])[];
}[] = [
    {
        colour: '#e6dfcf',
        tall: 0.32,
        line: [
            [8.15, -71.65],
            [8.9, -71],
            [9.9, -70.15],
        ],
    },
    {
        colour: '#6fa583',
        tall: 0.2,
        line: [
            [8.95, -69.2],
            [9.3, -68.75],
            [10.15, -68.05],
            [10.45, -67.75],
            [10.5, -66.4],
        ],
    },
    {
        colour: '#b98468',
        tall: 0.16,
        line: [
            [8.55, -68.65],
            [9.5, -67.8],
            [9.65, -67],
            [10.1, -66.5],
        ],
    },
    {
        colour: '#c98a66',
        tall: 0.26,
        line: [
            [10.35, -71.6],
            [10.35, -69.85],
        ],
    },
];
// The painted purple mountains that stand on the roofs behind Downtown.
const PEAKS = [
    [7.35, -72.6, 0.35],
    [7.7, -72.45, 0.62],
    [8.05, -72.3, 0.4],
    [8.4, -72.1, 0.7],
    [8.75, -71.85, 0.45],
    [9.1, -71.6, 0.6],
    [9.45, -71.25, 0.36],
    [9.75, -70.95, 0.5],
    [10.05, -70.6, 0.25],
] as const;
function addPeaks(put: Put): void {
    const at = (rise: number, back: number): Line =>
        PEAKS.map(([x, z, tall]): Point => [x + back, SHOPS - 0.02 + tall * rise, z - back]);
    put(band(at(0, 0), at(0.55, 0.02)), '#8f7fb0', [0, 0, 0]);
    put(band(at(0.55, 0.02), at(1, 0.04)), '#a99ac8', [0, 0, 0]);
    put(band(at(1, 0.04), at(0, 0.08)), '#8d8799', [0, 0, 0]);
}

const MACHINES = [
    [9.45, -71.9, 0.34, 1.1],
    [10.62, -71.4, 0.2, 2.9],
    [10.9, -71.4, 0.2, 2.9],
    [10.5, -69, 0.28, 0.26],
    [10.45, -68.4, 0.24, 0.3],
    [8.3, -72.5, 0.4, 0.3],
] as const;

// What stands on the roofs behind the land, which only a camera in the sky can see.
export function addToontownRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const [x, z, wide, deep] of DUCTS)
        put(new BoxGeometry(wide, 0.16, deep), PALE, [x, HALL + 0.08, z]);
    for (const x of BAYS) put(new BoxGeometry(0.85, 0.03, 0.66), GREY, [x, HALL + 0.01, -77.8]);
    put(new BoxGeometry(16, 0.06, 0.07), PALE, [2.4, HALL + 0.02, -75.35]);
    for (const { line, colour, tall } of FALSE_FRONTS)
        line.slice(1).forEach(([x1, z1], i) => {
            const [x0, z0] = line[i] ?? [x1, z1];
            const y = SHOPS + tall / 2 - 0.01;
            addTimber(put, colour, [x0, y, z0], [x1, y, z1], 0.07, tall);
        });
    addPeaks(put);
    for (const [x, z, wide, deep] of MACHINES)
        put(new BoxGeometry(wide, 0.18, deep), '#b3b6b2', [x, SHOPS + 0.09, z]);
}
