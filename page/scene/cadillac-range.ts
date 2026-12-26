import { CatmullRomCurve3, Color, Vector3 } from 'three';

import type { Flat } from '../map/types';
import type { Put } from './pieces';
import {
    drift,
    hash,
    painted,
    PALE_ROCK,
    RED_ROCK,
    rows,
    strataPaint,
    strip,
    type Strata,
} from './rock-faces';
import { addTimber, type Point } from './timber';

type Spot = readonly [x: number, z: number];

interface Cliff {
    // The line of its crest, with the land on the left and what it hides on the right.
    readonly line: readonly Spot[];
    // The height of the crest at each of those points.
    readonly tops: readonly number[];
    // How far its foot reaches out in front of the crest, and behind it.
    readonly front: number;
    readonly back: number;
    readonly rock: Strata;
    readonly seed: number;
    // Whether both sides are weathered alike, for ridges that stand in the open.
    readonly ridge?: true;
}

// The back wall of Ornament Valley, from the west gorge round the tunnel mouths to the north-east.
export const BACK_WALL: Cliff = {
    line: [
        [-7.7, 51.15],
        [-6, 51.05],
        [-4, 51.02],
        [-2, 51.05],
        [0, 51.02],
        [1.7, 51.05],
        [2.25, 51.5],
        [2.55, 52.3],
        [3.15, 52.95],
        [3.95, 53.55],
        [4.8, 53.85],
        [5.55, 53.55],
        [6.5, 52.45],
        [7.7, 50.9],
        [8.9, 49.4],
        [10.1, 47.95],
        [11.05, 46.7],
    ],
    tops: [2.3, 2.6, 2.7, 2.62, 2.7, 2.62, 2.6, 2.55, 2.6, 2.7, 2.7, 2.6, 2.5, 2.55, 2.4, 2.3, 1.9],
    front: 0.5,
    back: 0.14,
    rock: PALE_ROCK,
    seed: 11,
};
const NORTH_EAST: Cliff = {
    line: [
        [11.05, 46.7],
        [11.25, 45.6],
        [11.1, 44.4],
        [10.6, 43.3],
        [9.9, 42.35],
    ],
    tops: [1.9, 1.6, 1.75, 1.4, 0.8],
    front: 0.4,
    back: 0.2,
    rock: RED_ROCK,
    seed: 23,
};
const WEST_WALL: Cliff = {
    line: [
        [-7.85, 43.35],
        [-7.95, 44.6],
        [-7.9, 46],
        [-7.95, 47.4],
        [-7.9, 48.8],
        [-7.95, 50],
        [-7.7, 51.15],
    ],
    tops: [0.95, 1.25, 1.5, 1.75, 1.6, 2, 2.3],
    front: 0.38,
    back: 0.28,
    rock: RED_ROCK,
    seed: 31,
};
const INNER_RIDGE: Cliff = {
    line: [
        [3.5, 49.92],
        [2.2, 49.72],
        [0.6, 49.55],
        [-1, 49.55],
        [-2.2, 49.72],
        [-3.05, 49.8],
    ],
    tops: [0.55, 0.95, 1.25, 1.1, 1.35, 0.95],
    front: 0.33,
    back: 0.3,
    rock: RED_ROCK,
    seed: 41,
    ridge: true,
};
const CLIFFS = [BACK_WALL, NORTH_EAST, WEST_WALL, INNER_RIDGE];

// How far out from the crest the face stands at each share of its height, with its ledges.
const FACE = [
    [0, 1],
    [0.12, 0.9],
    [0.2, 0.7],
    [0.42, 0.6],
    [0.47, 0.47],
    [0.68, 0.38],
    [0.73, 0.24],
    [0.94, 0.14],
    [1, 0],
] as const;
const REAR = [
    [0.8, 0.35],
    [0.45, 0.6],
    [0, 1],
] as const;

export function crest({ line, tops }: Cliff, gap: number) {
    const curve = new CatmullRomCurve3(
        line.map(([x, z], i) => new Vector3(x, tops[i] ?? 1, z)),
        false,
        'centripetal',
    );
    const length = curve.getLength();
    const count = Math.ceil(length / gap);
    return Array.from({ length: count + 1 }, (_, i) => {
        const ahead = curve.getTangentAt(i / count);
        return {
            at: curve.getPointAt(i / count),
            front: new Vector3(ahead.z, 0, -ahead.x).normalize(),
            along: (i / count) * length,
        };
    });
}

// Upright, so that the fins above it have something to stand in.
const WALL_BACK = [
    [0.92, 1],
    [0, 1],
] as const;

function addCliff(put: Put, cliff: Cliff): void {
    const { front, back, rock, seed, ridge } = cliff;
    const columns = crest(cliff, 0.17);
    const row = (share: number, out: number, level: number) =>
        columns.map(({ at, front: ahead, along }, i) => {
            // Deep upright cracks between broad columns of rock, which run from foot to crest
            const flute = 0.62 + 0.55 * drift(along * 1.9, seed) - (hash(i, seed) > 0.72 ? 0.2 : 0);
            const worn = flute + 0.22 * (hash(i, seed + level) - 0.5);
            const reach = out >= 0 ? out * front * worn : out * back * (ridge ? worn : 1);
            const jag = 0.88 + 0.24 * drift(along * 2.6, seed + 9);
            const y = at.y * share * (share > 0.9 ? jag : 0.94 + 0.12 * drift(along, seed + level));
            return at.clone().addScaledVector(ahead, reach).setY(y);
        });
    const lines = [
        ...FACE.map(([share, out], level) => row(share, out, level)),
        ...(ridge ? REAR : WALL_BACK).map(([share, out], level) => row(share, -out, level + 20)),
    ];
    put(painted(rows(lines), strataPaint(rock)), 'painted', [0, 0, 0]);
}

interface Fin {
    // How far along the crest its foot is.
    readonly along: number;
    readonly height: number;
    readonly wide: number;
    readonly spike?: true;
}

const CREAM = ['#d9c6a8', '#cdb898', '#dfcfb4', '#c4ae90', '#d3bd9b'].map(
    (colour) => new Color(colour),
);
const SPIKE = [1, 1, 0.92, 0.74, 0.48, 0.22, 0.01];
const SLAB = [0.96, 1.03, 1.04, 0.96, 0.78, 0.52, 0.16];
const SPIKE_LEVELS = [0, 0.3, 0.52, 0.7, 0.84, 0.94, 1];
// Closer together towards the top, which is round
const SLAB_LEVELS = [0, 0.38, 0.62, 0.79, 0.91, 0.97, 1];
// How far its back reaches from the crest, which is less than the wall below does.
const REAR_DEPTH = 0.09;
const LEAN = 0.5;
const LOW = 1.2;

const CREST_GAP = 0.05;
const RANGE = crest(BACK_WALL, CREST_GAP);

// A place on the crest and the way out over the land, so that a fin bends with the wall it stands in.
function onCrest(along: number, out: number, y: number): Vector3 {
    const step = Math.max(0, along) / ((RANGE.at(-1)?.along ?? 1) / (RANGE.length - 1));
    const [from, to] = [RANGE[Math.floor(step)], RANGE[Math.floor(step) + 1]].map(
        (column) => column ?? RANGE.at(-1),
    );
    if (!from || !to) throw new Error('The range has no crest');
    const front = from.front.clone().lerp(to.front, step % 1);
    return from.at
        .clone()
        .lerp(to.at, step % 1)
        .addScaledVector(front, out)
        .setY(y);
}

// A slab of pale stone like the tail fin of a car, leaning along the range.
function addFin(put: Put, { along, height, wide, spike }: Fin): void {
    const widths = spike ? SPIKE : SLAB;
    const rings = (spike ? SPIKE_LEVELS : SLAB_LEVELS).map((level, row) => {
        const y = LOW + (height - LOW) * level;
        const half = (wide / 2) * (widths[row] ?? 1);
        const deep = (spike ? 0.24 : 0.34) * (1 - level * 0.45) * (level === 1 ? 0.5 : 1);
        return [
            [-1, 0],
            [-0.55, 1],
            [0.1, 1.08],
            [0.62, 0.9],
            [1, 0],
            [0.5, -1],
            [-0.5, -1],
            [-1, 0],
        ].map(([across = 0, depth = 0], i) => {
            const rough = 1 + 0.16 * (hash(i % 7, along * 3.1 + row) - 0.5);
            // The top slants the same way as the strata do
            const slant = spike ? 0 : across * half * -0.3 * level;
            return onCrest(
                along + across * half - (y - LOW) * LEAN,
                depth < 0 ? depth * REAR_DEPTH : depth * deep * rough,
                y + slant,
            );
        });
    });
    const top = rings.at(-1) ?? [];
    const cap = strip(
        top,
        top.map(() => top[0]?.clone().lerp(top[4] ?? new Vector3(), 0.5) ?? new Vector3()),
    );
    const faces = [...rows(rings), ...cap];
    const foot = onCrest(along, 0, 0);
    const way = onCrest(along + 0.1, 0, 0)
        .sub(foot)
        .normalize();
    const geometry = painted(faces, (at, _, dice) => {
        // Strata that lean with the slab
        const across = (at.x - foot.x) * way.x + (at.z - foot.z) * way.z + (at.y - LOW) * LEAN;
        const stripe = Math.floor(across * 9 + dice * 1.2 + 40) % CREAM.length;
        const colour = CREAM[stripe] ?? new Color(PALE_ROCK.ledge);
        return colour.clone().multiplyScalar(0.92 + 0.12 * dice);
    });
    put(geometry, 'painted', [0, 0, 0]);
}

// Each pair is a sharp spike and the broad rounded slab behind it, near a spot on the crest.
const PAIRS: readonly (readonly [at: Spot, height: number])[] = [
    [[-5.4, 51.05], 3.3],
    [[-2.6, 51.05], 4.1],
    [[0.4, 51.02], 3.7],
    [[3.5, 53.2], 3.9],
    [[6.6, 52.32], 4.55],
    [[8.3, 50.15], 4],
    [[9.9, 48.2], 3.4],
];

function alongCrest([x, z]: Spot): number {
    const away = ({ at }: (typeof RANGE)[number]) => Math.hypot(at.x - x, at.z - z);
    return RANGE.reduce(
        (best, column) => {
            const near = away(column);
            return near < best.near ? { near, along: column.along } : best;
        },
        { near: Infinity, along: 0 },
    ).along;
}

function addFins(put: Put): void {
    for (const [spot, height] of PAIRS) {
        const along = alongCrest(spot);
        addFin(put, { along: along + 0.78, height, wide: 0.78, spike: true });
        addFin(put, { along: along + 0.02, height: height * 0.96, wide: 1.46 });
        // A lower ramp of the same stone runs on to the next pair
        addFin(put, { along: along - 0.95, height: 2.5 + height * 0.09, wide: 1.4 });
    }
}

const STEEL = '#7a8088';

// The scaffold that holds the range up, bare on the side that guests never see.
function addScaffold(put: Put): void {
    const line = crest(BACK_WALL, 0.62).filter(({ at }) => at.x > 5.2 || at.x < 1.8);
    const foot = ({ at, front }: (typeof line)[number], out: number, y: number): Point => {
        const { x, z } = at.clone().addScaledVector(front, -out);
        return [x, y, z];
    };
    line.slice(1).forEach((to, i) => {
        const from = line[i];
        if (!from || from.at.distanceTo(to.at) > 1) return;
        // The show building stands right against the southern half
        if (to.at.x < 1.8) return;
        const top = Math.min(from.at.y, to.at.y) * 0.86;
        addTimber(put, STEEL, foot(to, 0.4, 0), foot(to, 0.24, top), 0.028);
        for (const share of [0.33, 0.66, 1]) {
            const out = 0.4 - 0.16 * share;
            addTimber(put, STEEL, foot(from, out, top * share), foot(to, out, top * share), 0.022);
        }
        addTimber(put, STEEL, foot(from, 0.4, 0), foot(to, 0.32, top * 0.5), 0.018);
        addTimber(put, STEEL, foot(to, 0.32, top * 0.5), foot(from, 0.24, top), 0.018);
    });
}

export function addRangeRock(put: Put): void {
    CLIFFS.forEach((cliff) => addCliff(put, cliff));
    addFins(put);
}

export function addCadillacRange(put: Put): void {
    addRangeRock(put);
    addScaffold(put);
}

export function rangeFootprints(): readonly Flat[] {
    return CLIFFS.flatMap((cliff) => {
        const columns = crest(cliff, 0.8);
        return columns.slice(1).map((to, i): Flat => {
            const from = columns[i] ?? to;
            const behind = cliff === BACK_WALL ? 0.44 : cliff.back * 1.2;
            const spot = ({ at, front }: typeof from, out: number) => [
                at.x + front.x * out,
                at.z + front.z * out,
            ];
            const before = cliff.front * 1.12;
            return [
                ...spot(from, before),
                ...spot(to, before),
                ...spot(to, -behind),
                ...spot(from, -behind),
            ];
        });
    });
}
