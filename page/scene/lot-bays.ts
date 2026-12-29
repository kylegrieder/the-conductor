import type { Flat } from '../map/types';
import { contains, extent, points, type Ring } from './outline';

export const BAY = { wide: 0.27, long: 0.5, rows: 1.7 } as const;
const EDGE = 0.3;

interface Layout {
    // A place inside the one lot that is laid out like this.
    readonly at: readonly [x: number, z: number];
    // Rows that run from north to south, and not from west to east.
    readonly down?: true;
    // From one pair of rows to the next, and where the middle of any one pair lies.
    readonly rows: number;
    readonly middle: number;
    // How far the bays lean, in radians, and whether every second pair leans the other way.
    readonly lean?: number;
    readonly herringbone?: true;
    // How wide a planted strip lies between the noses of a pair.
    readonly gap?: number;
    // Where the bays end and a road runs on over the same tarmac.
    readonly east?: number;
}

// How the bays of each lot lie on the aerial photograph.
const LAYOUTS: readonly Layout[] = [
    { at: [-41.5, 17], down: true, rows: 2, middle: -41.65, gap: 0.36 },
    { at: [-81, -25], down: true, rows: 1.85, middle: -80.95 },
    {
        at: [-70, 45],
        down: true,
        rows: 1.63,
        middle: -70.75,
        lean: 0.52,
        herringbone: true,
        east: -54.3,
    },
    { at: [-55, 16], down: true, rows: 2, middle: -56.5 },
    { at: [-57, -20], down: true, rows: 1.88, middle: -57.1 },
    { at: [-71, -10], down: true, rows: 2.08, middle: -71.95, gap: 0.36 },
    { at: [-70, -30], rows: 1.62, middle: -29.3, lean: -0.62 },
    { at: [-52, -83], rows: 1.6, middle: -83.25, lean: -0.45 },
    { at: [-42, -84], rows: 1.6, middle: -83.25, lean: -0.45 },
];
// Where shuttle buses wait, and no cars.
const BUS_LOT = [-68.5, -18] as const;

type Way = readonly [x: number, z: number];

export interface Bay {
    readonly x: number;
    readonly z: number;
    // From its middle to the end where the car's nose is, and to its neighbour halfway.
    readonly long: Way;
    readonly side: Way;
}

const FIRST = EDGE + BAY.long;

// The middle of each pair of rows, across a lot from one edge to the other.
function middles(near: number, far: number, layout: Layout | undefined): readonly number[] {
    const { rows, middle } = layout ?? { rows: BAY.rows, middle: near + FIRST };
    // A pair whose middle lies past an edge can still have one row inside it
    const start = middle + Math.ceil((near - BAY.long - middle) / rows) * rows;
    const count = Math.max(Math.ceil((far + BAY.long - start) / rows), 0);
    return Array.from({ length: count }, (_, i) => start + i * rows);
}

const isInside = (corners: Ring, { x, z, long, side }: Bay): boolean =>
    [-1, 1].every((right) =>
        [-1, 1].every((end) =>
            contains(
                corners,
                x + right * side[0] + end * long[0],
                z + right * side[1] + end * long[1],
            ),
        ),
    );

// Every bay that lies wholly inside a lot, row by row.
export function bayRows(outline: Flat): readonly (readonly Bay[])[] {
    const corners = points(outline);
    if (contains(corners, ...BUS_LOT)) return [];
    const layout = LAYOUTS.find(({ at }) => contains(corners, ...at));
    const {
        down,
        rows = BAY.rows,
        middle: known = 0,
        lean = 0,
        herringbone,
        gap = 0,
    } = layout ?? {};
    const { x0, x1, z0, z1 } = extent(corners);
    const [from, to, near, far] = down ? [z0, z1, x0, x1] : [x0, x1, z0, z1];
    const place = (along: number, across: number): Way =>
        down ? [across, along] : [along, across];
    const wide = BAY.wide / Math.cos(lean);
    const count = Math.max(Math.floor((to - from - 2 * EDGE) / wide), 0);
    return middles(near, far, layout).map((middle) => {
        const flip = herringbone && Math.round((middle - known) / rows) % 2 !== 0;
        const [ahead, across] = [Math.sin(flip ? -lean : lean) / 2, Math.cos(lean) / 2];
        const long = place(ahead * BAY.long, across * BAY.long);
        const back: Way = [-long[0], -long[1]];
        const [out, away] = place(ahead * BAY.long, across * BAY.long + gap / 2);
        const side = place(wide / 2, 0);
        return Array.from({ length: count }, (_, i) => {
            const [x, z] = place(from + EDGE + (i + 0.5) * wide, middle);
            return [
                { x: x - out, z: z - away, long, side },
                { x: x + out, z: z + away, long: back, side },
            ];
        })
            .flat()
            .filter((bay) => bay.x < (layout?.east ?? Infinity) && isInside(corners, bay));
    });
}

// The line down one side of each bay, from one end to the other.
export const bayLines = (outline: Flat): readonly (readonly [from: Way, to: Way])[] =>
    bayRows(outline)
        .flat()
        .map(({ x, z, long, side }) => {
            const [a, b] = [x - side[0], z - side[1]];
            return [
                [a - long[0], b - long[1]],
                [a + long[0], b + long[1]],
            ];
        });
