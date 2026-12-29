import type { Flat, PropKind, ResortMap } from '../map/types';
import { contains, extent, points, ring } from '../scene/outline';
import { createRandom } from '../scene/random';
import { inBuenaVista, inCampus, inCarsLand, inGalaxy, inMermaid, inToonRailway } from './regions';
import { SOLID } from './solid';

type Spot = readonly [x: number, z: number];

const spots = (line: Flat): readonly Spot[] =>
    Array.from({ length: line.length / 2 }, (_, i) => [line[i * 2] ?? 0, line[i * 2 + 1] ?? 0]);

const isLater = (x: number, z: number): boolean =>
    [inGalaxy, inCarsLand, inCampus, inBuenaVista, inMermaid, inToonRailway].some((has) =>
        has(x, z),
    );

function middleOf(outline: Flat): Spot {
    const all = spots(outline);
    const mean = (axis: 0 | 1) => all.reduce((sum, spot) => sum + spot[axis], 0) / all.length;
    return [mean(0), mean(1)];
}
const stood = (outline: Flat): boolean => !isLater(...middleOf(outline));

// What is left of a line once the stretches that came later are cut out of it.
export function uncut(line: Flat): readonly Flat[] {
    const runs: number[][] = [[]];
    for (const [x, z] of spots(line)) {
        if (!isLater(x, z)) runs.at(-1)?.push(x, z);
        else if (runs.at(-1)?.length) runs.push([]);
    }
    return runs.filter(({ length }) => length >= 4);
}

// The railroad's north side from the river to Tomorrowland, as OpenHistoricalMap has it until 2016.
const OLD_NORTH_LINE: Flat = [
    -35.2, -47, -34.5, -49.3, -33.5, -51.5, -32.6, -53, -31, -54.3, -29.3, -55.4, -27.7, -56.2,
    -25.6, -56.8, -23, -56.7, -16.4, -56.2, -9.5, -56.3, -6.2, -56.7, -4.8, -56.9, -2, -57.2, 1.8,
    -57.4, 8.2, -57.3, 15.6, -57.2, 18, -57.3, 20, -57.2, 21.6, -57.1, 22.9, -56.7, 24, -56.4, 25.4,
    -55.7, 26.7, -54.7,
];
const [WEST_END, EAST_END] = [
    [-35.2, -47],
    [26.7, -54.7],
] as const;

const nearestTo = (all: readonly Spot[], [x, z]: Spot): number =>
    all.reduce(
        (best, [px, pz], i) => {
            const away = Math.hypot(px - x, pz - z);
            return away < best.away ? { i, away } : best;
        },
        { i: 0, away: Infinity },
    ).i;

// Joins the old north side to the rest of today's loop, which still runs where it did.
export function oldRailroad(railroad: Flat): Flat {
    const loop = spots(railroad).slice(0, -1);
    const [west, east] = [nearestTo(loop, WEST_END), nearestTo(loop, EAST_END)];
    const steps = (east - west + loop.length) % loop.length;
    const through = loop[(west + Math.round(steps / 2)) % loop.length];
    const northFirst = (through?.[1] ?? 0) < -47;
    const kept = Array.from({ length: loop.length }, (_, i) => {
        const at = northFirst ? (east + i) % loop.length : (west + i) % loop.length;
        return { at, spot: loop[at] ?? WEST_END };
    });
    const end = kept.findIndex(({ at }) => at === (northFirst ? west : east));
    const rest = kept.slice(1, end).map(({ spot }) => spot);
    const north = spots(OLD_NORTH_LINE);
    const line = [...(northFirst ? north : north.toReversed()), ...rest];
    return [...line, ...line.slice(0, 1)].flat();
}

// The bend at the north end of the Rivers of America, from its west bank round to its east bank.
const OLD_BEND: readonly Spot[] = [
    [-33.9, -47.6],
    [-33.2, -50],
    [-31.8, -52.2],
    [-29.6, -53.9],
    [-26.8, -54.9],
    [-23.8, -54.9],
    [-21.4, -53.8],
    [-20.2, -51.8],
    [-20.4, -49.4],
    [-21.8, -47.2],
];
const isRiver = (outline: Flat): boolean => {
    const xs = spots(outline).map(([x]) => x);
    const zs = spots(outline).map(([, z]) => z);
    return Math.min(...xs) < -32 && Math.max(...xs) > -17 && Math.min(...zs) < -48;
};

export function oldRiver(outline: Flat): Flat {
    const shore = spots(outline);
    const isNorth = ([x, z]: Spot) => z < -47 && x < -20;
    const start = shore.findIndex(
        (spot, i) => !isNorth(spot) && isNorth(shore[(i + 1) % shore.length] ?? spot),
    );
    if (start < 0) return outline;
    const turned = [...shore.slice(start + 1), ...shore.slice(0, start + 1)];
    const south = turned.filter((spot) => !isNorth(spot));
    const [last] = south.slice(-1);
    const fromWest = (last?.[0] ?? 0) < -26;
    return [...south, ...(fromWest ? OLD_BEND : OLD_BEND.toReversed())].flat();
}

const LATER_PROPS: ReadonlySet<PropKind> = new Set([
    ...(['falcon', 'xwing', 'awing', 'echelon', 'courthouse', 'cone', 'tirestack'] as const),
    ...(['quonset', 'geodesic', 'carthay', 'swings'] as const),
]);

// Guests' cars stood on what had been part of Disneyland's own car park.
export const TIMON: Flat = [
    -3.4, 31.4, 2, 28.6, 20, 28.6, 20, 46, 11.4, 46.4, 10.4, 50.4, -6.6, 50.4, -7.4, 42, -2.4, 37,
];
const WOODS: readonly Flat[] = [
    // Behind the river, on both sides of the railroad
    [
        -41.6, -50, -36.4, -50, -34.6, -53.6, -31, -56.2, -25.4, -58.4, -14, -58, -10.4, -58.2,
        -10.6, -61.4, -16, -63.4, -27, -63.6, -37, -60.4, -41.6, -56,
    ],
    [-19.4, -54.6, -15.8, -54.6, -15.8, -51.2, -18.8, -50.8],
];
// Sunshine Plaza and the way to it from the gates.
const PLAZAS: readonly Flat[] = [
    [
        -7.4, 5.6, 8.8, 5.6, 8.8, 9.4, 3.2, 10.4, 3.2, 14.6, 4.2, 16.4, 4.2, 20.4, 0, 21.8, -4.4,
        20.6, -4.6, 15.6, -2.8, 13.4, -2.8, 10.6, -7.4, 10.4,
    ],
    // Before the farm and the film theatre
    [-1, 21, 4, 19.4, 12, 20.4, 12.6, 22.4, 5, 23.4, -1.6, 25.6],
];
const FIELDS: readonly Flat[] = [
    [5.2, 24, 11.4, 23.2, 11.6, 25.6, 5.4, 26.6],
    [-0.6, 26.2, 4.6, 24.2, 4.8, 26.6, 0.6, 27.6],
];

// One tree for about every 60 square metres, which is how close they stood behind the river.
const PER_TREE = 0.6;
function treesIn(outline: Flat): Flat {
    const random = createRandom(31);
    const corners = ring(outline);
    const { x0, x1, z0, z1 } = extent(corners);
    const tries = Math.round(((x1 - x0) * (z1 - z0)) / PER_TREE);
    return Array.from({ length: tries }, () => [
        x0 + (x1 - x0) * random(),
        z0 + (z1 - z0) * random(),
    ])
        .filter(([x = 0, z = 0]) => contains(corners, x, z) && !besideRails(x, z))
        .flat();
}
const railSpots = spots(OLD_NORTH_LINE);
const besideRails = (x: number, z: number): boolean =>
    railSpots.slice(1).some(([bx, bz], i) => {
        const [ax, az] = railSpots[i] ?? [bx, bz];
        const share =
            ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2);
        const at = Math.min(1, Math.max(0, share));
        return Math.hypot(ax + (bx - ax) * at - x, az + (bz - az) * at - z) < 0.7;
    });

const pairsOutside = (flat: Flat): Flat =>
    spots(flat)
        .filter(([x, z]) => !isLater(x, z))
        .flat();

// Leaves out the trees of today that would grow through what stood there then.
const SHAPES = SOLID.map(({ outline }) => points(outline));
const clear = (trees: Flat): Flat =>
    spots(trees)
        .filter(([x, z]) => !SHAPES.some((shape) => contains(shape, x, z)))
        .flat();

// Today's map with all that was built after 8 February 2001 taken out again.
export function asOf2001(map: ResortMap): ResortMap {
    const lines = (all: readonly Flat[]) => all.flatMap(uncut);
    const areas = <T extends { readonly outline: Flat }>(all: readonly T[]) =>
        all.filter(({ outline }) => stood(outline));
    return {
        ...map,
        buildings: [...areas(map.buildings), ...SOLID],
        props: map.props.filter(({ kind }) => !LATER_PROPS.has(kind)),
        water: areas(map.water).map((body) =>
            isRiver(body.outline) ? { ...body, outline: oldRiver(body.outline) } : body,
        ),
        bridges: areas(map.bridges),
        paths: lines(map.paths),
        plazas: [...map.plazas.filter(stood), ...PLAZAS],
        roads: lines(map.roads),
        parking: [...map.parking, TIMON],
        green: [
            ...WOODS.map((outline) => ({ kind: 'wood' as const, outline })),
            ...areas(map.green),
            ...FIELDS.map((outline) => ({ kind: 'grass' as const, outline })),
        ],
        fences: map.fences.flatMap((fence) =>
            uncut(fence.line).map((line) => ({ ...fence, line })),
        ),
        ground: {
            paved: map.ground.paved.filter(stood),
            planted: map.ground.planted.filter(stood),
        },
        rocks: map.rocks.filter(stood),
        trees: [...clear(pairsOutside(map.trees)), ...clear(WOODS.flatMap(treesIn))],
        surveyedTrees: clear(pairsOutside(map.surveyedTrees)),
        railroad: oldRailroad(map.railroad),
    };
}
