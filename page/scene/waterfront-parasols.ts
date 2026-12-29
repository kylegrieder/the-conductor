import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Pieces } from './pieces';
import { addUmbrella } from './umbrellas';

interface Parasols {
    readonly colour: string;
    readonly size: number;
    readonly high?: number;
    // Where each one stands, as x, z, x, z, read off the aerial photograph.
    readonly spots: Flat;
}

const PARASOLS: readonly Parasols[] = [
    // The terrace of San Fransokyo's bridge, under a roof of parasols that touch
    {
        colour: '#e2567f',
        size: 0.16,
        spots: [
            -12.07, 36.21, -12, 36.48, -12.05, 36.7, -11.87, 36.98, -11.85, 36.55, -11.64, 36.98,
            -11.7, 36.33, -11.71, 36.5, -11.52, 37.05, -11.46, 36.1, -11.45, 36.25, -11.3, 36.95,
            -11.15, 36.1, -11.08, 36.25, -11.24, 37.17, -11.05, 36.95, -11.01, 36.72, -10.88, 37.21,
            -10.86, 36.48, -10.68, 37.06, -10.74, 36.65, -10.56, 36.88, -10.35, 36.6, -10.17, 36.78,
            -9.95, 36.67, -11.2, 35, -10.95, 34.82, -10.72, 34.6,
        ],
    },
    {
        colour: '#3560b0',
        size: 0.13,
        spots: [-7.99, 35.98, -7.75, 35.8, -7.6, 35.05],
    },
    // The cannery's terrace over the water
    {
        colour: '#efe9d2',
        size: 0.17,
        spots: [-13.97, 40.2, -13.73, 40.52, -13.49, 40.84, -14.18, 41.25],
    },
    // The midway of Pixar Pier
    {
        colour: '#f2be2c',
        size: 0.16,
        spots: [
            -31.36, 45.41, -30.58, 45.97, -29.55, 46.4, -29.12, 46.62, -28.52, 46.95, -28.22, 47.12,
            -27.4, 48.92, -26, 49, -25.55, 48.75, -22.3, 48.5, -19, 49.08,
        ],
    },
    // Round the jellyfish and Golden Zephyr
    { colour: '#e8922e', size: 0.15, spots: [-32.33, 32.83, -32.95, 33.28, -30.32, 33.51] },
    // The shaded lanes where people wait for the Incredicoaster
    {
        colour: '#eef0ec',
        size: 0.2,
        high: 0.46,
        spots: [
            -15.24, 49.27, -15.38, 49.68, -15.52, 50.08, -15.66, 50.6, -14.74, 49.02, -14.87, 49.42,
            -15.02, 49.83, -15.17, 50.2, -15.42, 50.86, -14.38, 49.08, -14.5, 49.55, -14.62, 49.96,
            -14.77, 50.36,
        ],
    },
];

const spotsOf = ({ spots }: Parasols): readonly (readonly [number, number])[] =>
    spots.flatMap((x, i) => (i % 2 ? [] : [[x, spots[i + 1] ?? 0] as const]));

export function addParasols(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const set of PARASOLS)
        for (const [x, z] of spotsOf(set))
            addUmbrella(put, x, z, set.colour, set.size, set.high, !set.high);
}

export const parasolPoles = (): readonly Flat[] =>
    PARASOLS.flatMap((set) => spotsOf(set).map(([x, z]) => circle(x, z, set.high ? 0.04 : 0.07)));

export const parasolRoofs = (): readonly Flat[] =>
    PARASOLS.flatMap((set) => spotsOf(set).map(([x, z]) => circle(x, z, set.size)));
