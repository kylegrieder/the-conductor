import type { Flat } from '../map/types';
import { BUENA_WALKS } from './buena-walks';
import { CARS_WALKS } from './cars-walks';
import { HOTEL_WALKS } from './grand-californian-grounds';
import { HOLLYWOOD_WALKS } from './hollywood-walks';
import { WATERFRONT_WALKS, WATERFRONT_WAYS } from './waterfront-ways';

type Spot = readonly [x: number, z: number];

// A footbridge that climbs from its first end, and comes down again unless it leads indoors.
export interface RaisedWay {
    readonly line: readonly Spot[];
    readonly width: number;
    readonly rise: number;
    // How far along the bridge its slope runs.
    readonly ramp: number;
    readonly indoors?: true;
}

// The oval walkway in front of Pirates of the Caribbean, whose northern half is the deck.
export const OVAL = {
    x: -17.05,
    z: -24.95,
    outer: [1.9, 0.98],
    inner: [1.34, 0.46],
    rise: 0.25,
} as const;

// The timber bridge that carries Indiana Jones Adventure's queue into the jungle.
export const QUEUE_BRIDGE = {
    from: [-14, -21.8],
    to: [-11.85, -23.45],
    width: 0.3,
    rise: 0.375,
    ramp: 0.24,
} as const;

// The zig-zag up to the Hungry Bear's upper deck.
export const HUNGRY_BEAR_BRIDGE: RaisedWay = {
    line: [
        [-30.85, -37.3],
        [-31.6, -37.6],
        [-32.1, -37.08],
        [-32.68, -37.72],
        [-32.76, -38.66],
    ],
    width: 0.34,
    rise: 0.36,
    ramp: 2.1,
    indoors: true,
};

// The broad log bridge that carries the Big Thunder Trail over Bear Creek.
export const TRAIL_BRIDGE: RaisedWay = {
    line: [
        [-16.88, -45.25],
        [-16.37, -46.4],
    ],
    width: 0.66,
    rise: 0.125,
    ramp: 0.34,
};

// The little arch in Bayou Country where people race sticks.
export const POOH_BRIDGE: RaisedWay = {
    line: [
        [-38.25, -35.86],
        [-38.1, -36.46],
    ],
    width: 0.22,
    rise: 0.12,
    ramp: 0.24,
};

// The platform of Mickey's Toontown Depot, which runs on over the way in to the land.
export const DEPOT_PLATFORM: RaisedWay = {
    line: [
        [1.02, -63.62],
        [0.92, -63.96],
        [1.45, -64.04],
        [2.4, -63.82],
        [4.35, -63.38],
        [5.5, -63.1],
        [5.5, -62.74],
        [4.5, -62.76],
    ],
    width: 0.24,
    rise: 0.5,
    ramp: 1.05,
};

// The toy footbridge in Goofy's yard, and the one that leads to it from the lane.
export const YARD_BRIDGE: RaisedWay = {
    line: [
        [2, -66.28],
        [2.7, -65.88],
        [3.36, -65.65],
        [3.47, -65.92],
    ],
    width: 0.24,
    rise: 0.14,
    ramp: 0.4,
};
export const PARK_BRIDGE: RaisedWay = {
    line: [
        [2.02, -68.1],
        [2.42, -67.96],
        [2.6, -67.52],
    ],
    width: 0.2,
    rise: 0.08,
    ramp: 0.2,
};

// The arches over the canal of "it's a small world", high enough for its boats and their guests.
export const CANAL_BRIDGES: readonly RaisedWay[] = [
    {
        line: [
            [13.94, -60],
            [12.52, -60.4],
        ],
        width: 0.24,
        rise: 0.26,
        ramp: 0.46,
    },
    {
        line: [
            [9.22, -59.4],
            [9.5, -60.3],
            [9.85, -60.3],
            [10.3, -60.28],
        ],
        width: 0.22,
        rise: 0.26,
        ramp: 0.5,
    },
];

const [OUT_X, OUT_Z] = OVAL.outer;
const [IN_X, IN_Z] = OVAL.inner;
const [MID_X, MID_Z] = [(OUT_X + IN_X) / 2, (OUT_Z + IN_Z) / 2];
const GENTLE = 0.42;
const { from: FOOT, to: HEAD } = QUEUE_BRIDGE;
const QUEUE_WAY: RaisedWay = {
    line: [FOOT, HEAD],
    width: QUEUE_BRIDGE.width,
    rise: QUEUE_BRIDGE.rise,
    ramp: QUEUE_BRIDGE.ramp * Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]),
};

interface Stretch {
    readonly way: RaisedWay;
    readonly from: Spot;
    readonly ahead: Spot;
    readonly length: number;
    // How far along the way this stretch starts, and how long the whole way is.
    readonly before: number;
    readonly total: number;
}

function stretchesOf(way: RaisedWay): readonly Stretch[] {
    const legs = way.line.slice(1).map((to, i) => {
        const from = way.line[i] ?? to;
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const ahead: Spot = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
        return { from, ahead, length };
    });
    const total = legs.reduce((sum, { length }) => sum + length, 0);
    return legs.map((leg, i) => {
        const before = legs.slice(0, i).reduce((sum, { length }) => sum + length, 0);
        return { ...leg, way, before, total };
    });
}

const WAYS = [
    QUEUE_WAY,
    HUNGRY_BEAR_BRIDGE,
    TRAIL_BRIDGE,
    POOH_BRIDGE,
    DEPOT_PLATFORM,
    YARD_BRIDGE,
    PARK_BRIDGE,
    ...CANAL_BRIDGES,
    ...WATERFRONT_WAYS,
].map(stretchesOf);

const STRETCHES = WAYS.flat();

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

// How high a bridge's deck is, by how far along it somebody has walked.
export function climb({ rise, ramp, indoors }: RaisedWay, along: number, total: number): number {
    return rise * clamp((indoors ? along : Math.min(along, total - along)) / ramp);
}

const cellOf = (x: number, z: number) => Math.floor(x) * 4096 + Math.floor(z);

// Filed by where they lie, because every step of everybody's walk asks and hardly any is near one.
const FILED = new Map<number, Stretch[]>();
for (const stretch of STRETCHES) {
    const { from, ahead, length, way } = stretch;
    const room = way.width / 2 + 0.15;
    const [xs, zs] = [0, 1].map((axis) => {
        const [start, end] = [from[axis] ?? 0, (from[axis] ?? 0) + (ahead[axis] ?? 0) * length];
        return [Math.floor(Math.min(start, end) - room), Math.floor(Math.max(start, end) + room)];
    });
    for (let x = xs?.[0] ?? 0; x <= (xs?.[1] ?? 0); x++) {
        for (let z = zs?.[0] ?? 0; z <= (zs?.[1] ?? 0); z++) {
            const cell = cellOf(x, z);
            FILED.set(cell, [...(FILED.get(cell) ?? []), stretch]);
        }
    }
}
const NOWHERE: readonly Stretch[] = [];
const stretchesNear = (x: number, z: number) => FILED.get(cellOf(x, z)) ?? NOWHERE;

function place({ from, ahead, length, way }: Stretch, x: number, z: number) {
    const [dx, dz] = [x - from[0], z - from[1]];
    const share = (dx * ahead[0] + dz * ahead[1]) / length;
    const along = clamp(share) * length;
    const aside = Math.hypot(dx - ahead[0] * along, dz - ahead[1] * along);
    return { share, along, aside, on: aside <= way.width / 2 };
}

// How high the oval's deck is, by how far round from its nearer end.
function ovalRise(across: number, north: number): number {
    const [x, z] = [Math.abs(across) / MID_X, north / MID_Z];
    return OVAL.rise * smooth(clamp(z / Math.max(x + z, 1e-6) / GENTLE));
}

export function ovalPoint(angle: number, edge: 'outer' | 'inner'): readonly [Spot, number] {
    const [a, b] = OVAL[edge];
    const [across, north] = [Math.cos(angle) * a, Math.sin(angle) * b];
    return [[OVAL.x + across, OVAL.z - north], ovalRise(across, north)];
}

const northOfOval = (z: number) => OVAL.z - z;

function onOval(x: number, z: number): boolean {
    const [across, north] = [x - OVAL.x, northOfOval(z)];
    const within = (across / OUT_X) ** 2 + (north / OUT_Z) ** 2 <= 1;
    return north > 0 && within && (across / IN_X) ** 2 + (north / IN_Z) ** 2 >= 1;
}

const onWay = ([first]: readonly Stretch[], x: number, z: number) =>
    stretchesNear(x, z).some((stretch) => stretch.way === first?.way && place(stretch, x, z).on);

// How wide the footbridge under somebody is, if they are on one.
export const bridgeWidth = (x: number, z: number): number | undefined =>
    WAYS.find((way) => onWay(way, x, z))?.[0]?.way.width;

// How high guests stand above the ground, which is nowhere but on the raised ways.
export function raisedAt(x: number, z: number): number {
    if (onOval(x, z)) return ovalRise(x - OVAL.x, northOfOval(z));
    let highest = 0;
    for (const stretch of stretchesNear(x, z)) {
        const { way, before, total } = stretch;
        const { on, along } = place(stretch, x, z);
        if (on) highest = Math.max(highest, climb(way, before + along, total));
    }
    return highest;
}

// The walk round the oval's deck, in stretches short enough to follow its curve.
export const OVAL_WALK: readonly (readonly [Spot, Spot])[] = Array.from({ length: 10 }, (_, i) => {
    const at = (step: number): Spot => {
        const angle = 0.12 + (step / 10) * (Math.PI - 0.24);
        return [OVAL.x + Math.cos(angle) * MID_X, OVAL.z - Math.sin(angle) * MID_Z];
    };
    return [at(i), at(i + 1)];
});

// Walks that the map leaves out or draws beside the bridge they belong to.
interface Walk {
    readonly line: readonly Spot[];
    readonly width: number;
    readonly under?: true;
    // How many times busier it is than other walks of its length.
    readonly weight?: number;
}
export const EXTRA_WALKS: readonly Walk[] = [
    ...CARS_WALKS,
    ...BUENA_WALKS,
    ...HOLLYWOOD_WALKS,
    ...HOTEL_WALKS,
    ...[DEPOT_PLATFORM, YARD_BRIDGE, PARK_BRIDGE].map(({ line, width }) => ({
        line,
        width: width - 0.12,
    })),
    // Under the railroad, into Mickey's Toontown
    {
        line: [
            [6.45, -63.75],
            [6.62, -63.17],
            [6.7, -62.6],
        ],
        width: 0.8,
    },
    ...WATERFRONT_WALKS,
];

// How far rails stand out from the edge of a deck.
const RAIL = 0.02;

// What the raised ways cover, where nobody can stand on the ground.
export function raisedFootprints(): readonly Flat[] {
    const arc = (edge: 'outer' | 'inner') =>
        Array.from({ length: 13 }, (_, i) => ovalPoint((i / 12) * Math.PI, edge)[0]);
    const decks = WAYS.flat().map(({ from: [x, z], ahead: [ax, az], length, way }) => {
        const half = way.width / 2 + RAIL;
        return [0, length, length, 0].flatMap((along, i) => {
            const side = i < 2 ? half : -half;
            return [x + ax * along - az * side, z + az * along + ax * side];
        });
    });
    return [[...arc('outer'), ...arc('inner').toReversed()].flat(), ...decks];
}

const float = (value: number) => value.toFixed(5);

function stretchSums({ from, ahead, length, before, total, way }: Stretch, i: number): string {
    const along = `${float(before)} + t${i}`;
    const climbed = way.indoors
        ? along
        : `min(${along}, ${float(total)} - ${along.replace('+', '-')})`;
    return `
    float x${i} = at.x - ${float(from[0])};
    float z${i} = at.y - ${float(from[1])};
    float t${i} = clamp(x${i} * ${float(ahead[0])} + z${i} * ${float(ahead[1])}, 0., ${float(length)});
    float a${i} = x${i} - t${i} * ${float(ahead[0])};
    float b${i} = z${i} - t${i} * ${float(ahead[1])};
    float on${i} = step(a${i} * a${i} + b${i} * b${i}, ${float((way.width / 2) ** 2)});
    float h${i} = on${i} * clamp((${climbed}) / ${float(way.ramp)}, 0., 1.) * ${float(way.rise)};`;
}

const highest = STRETCHES.map((_, i) => `h${i}`).reduce((most, next) => `max(${most}, ${next})`);

// The same heights for the crowd's shader, in plain sums that a test can also work out.
export const RAISED_AT = `
float raisedAt(vec2 at) {
    float across = at.x - ${float(OVAL.x)};
    float north = ${float(OVAL.z)} - at.y;
    float outer = across * across / ${float(OUT_X ** 2)} + north * north / ${float(OUT_Z ** 2)};
    float inner = across * across / ${float(IN_X ** 2)} + north * north / ${float(IN_Z ** 2)};
    float deck = step(.000001, north) * step(outer, 1.) * step(1., inner);
    float east = abs(across) / ${float(MID_X)};
    float up = north / ${float(MID_Z)};
    float turn = clamp(up / max(east + up, .000001) / ${float(GENTLE)}, 0., 1.);
    ${STRETCHES.map(stretchSums).join('')}
    return deck * turn * turn * (3. - 2. * turn) * ${float(OVAL.rise)} + ${highest};
}`;

const STEP = 0.03;
const LEVEL = 0.025;
// The room that a walker needs between their middle and a rail.
const ELBOW = 0.045;
// The same for somebody on the ground outside, where the rail's posts stand out.
const BESIDE = 0.08;
const REACH = 1;
const BOXES = [
    ...raisedFootprints().map((outline) => {
        const xs = outline.filter((_, i) => i % 2 === 0);
        const zs = outline.filter((_, i) => i % 2 === 1);
        return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] as const;
    }),
];
const nearAny = (x: number, z: number) =>
    BOXES.some(
        ([x0, x1, z0, z1]) => x > x0 - REACH && x < x1 + REACH && z > z0 - REACH && z < z1 + REACH,
    );

// Whether a point lies past one end of a bridge instead of beside it.
function pastEnd(way: readonly Stretch[], [x, z]: Spot): boolean {
    const [first, last] = [way[0], way.at(-1)];
    if (!first || !last) return false;
    return place(first, x, z).share <= 0 || place(last, x, z).share >= 1;
}

// Whether a step goes on or off a raised way through its rail instead of at one of its ends.
function throughRail(before: Spot, after: Spot): boolean {
    const outsideOval = [before, after].find((spot) => !onOval(...spot));
    if (outsideOval && (onOval(...before) || onOval(...after))) {
        return northOfOval(outsideOval[1]) > 0;
    }
    // Decks that meet at one height, like a boardwalk's and its bridge's, have no rail between.
    const [low, high] = [raisedAt(...before), raisedAt(...after)].toSorted((a, b) => a - b);
    if (low && high && low > LEVEL && high - low < LEVEL) return false;
    if (!stretchesNear(...before).length && !stretchesNear(...after).length) return false;
    return WAYS.some((way) => {
        const [was, is] = [onWay(way, ...before), onWay(way, ...after)];
        return was !== is && !pastEnd(way, was ? after : before);
    });
}

// Whether somebody would brush against the rail of a raised way, from either side of it.
function hugsRail(x: number, z: number): boolean {
    if (onOval(x, z)) return false;
    const sides = stretchesNear(x, z).map((stretch) => {
        const [dx, dz] = [x - stretch.from[0], z - stretch.from[1]];
        const [ax, az] = stretch.ahead;
        const along = dx * ax + dz * az;
        const beside = along > -ELBOW && along < stretch.length + ELBOW;
        const { aside } = place(stretch, x, z);
        const half = stretch.way.width / 2;
        if (aside <= half - ELBOW) return 'clear';
        return beside && Math.abs(dx * az - dz * ax) < half + BESIDE ? 'rail' : 'away';
    });
    return sides.includes('rail') && !sides.includes('clear');
}

// Whether a straight walk joins and leaves the raised ways only at their ends.
export function keepsToEnds([x0, z0]: Spot, [x1, z1]: Spot): boolean {
    if (!nearAny(x0, z0) && !nearAny(x1, z1)) return true;
    if (hugsRail(x0, z0)) return false;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
    let before: Spot = [x0, z0];
    for (let i = 1; i <= steps; i++) {
        const here: Spot = [x0 + ((x1 - x0) * i) / steps, z0 + ((z1 - z0) * i) / steps];
        if (throughRail(before, here) || hugsRail(...here)) return false;
        before = here;
    }
    return true;
}
