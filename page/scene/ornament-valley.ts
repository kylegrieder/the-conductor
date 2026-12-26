import { Color, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { circle } from './outline';
import type { Put } from './pieces';
import {
    roadPoints,
    RACE,
    RACE_TUNNELS,
    SCENIC,
    SCENIC_TUNNELS,
    type Road,
    type Span,
} from './racers-road';
import {
    drift,
    hash,
    painted,
    RED_ROCK,
    rows,
    strataPaint,
    type Face,
    type FacePaint,
    type Strata,
} from './rock-faces';
import { addBoulder } from './rock-shapes';
import { addTunnel, tunnelFootprints, type Tunnel, type TunnelPoint } from './rock-tunnel';

type Spot = readonly [x: number, z: number];

const BEYOND = 0.27;
const SALMON = { side: '#c98a66', ledge: '#dcb08c', shade: '#96573f' };

// Carries a closed tunnel on past the end of its road, so that no car pokes out through the rock.
function pastEnd(points: readonly TunnelPoint[], closed: 'first' | 'last'): TunnelPoint[] {
    const line = closed === 'first' ? points : points.toReversed();
    const [end, next] = [line[0], line[1]];
    if (!end || !next) return [...points];
    const out = end.at.clone().sub(next.at).setY(0).setLength(BEYOND);
    const longer = [{ ...end, at: end.at.clone().add(out) }, ...line];
    return closed === 'first' ? longer : longer.toReversed();
}

const onRoad = (road: Road, [from, to]: Span): TunnelPoint[] => {
    const count = Math.max(5, Math.round((to - from) / 0.24));
    return roadPoints(road, (to - from) / count, from, to).map(({ at, side, half }) => ({
        at,
        side,
        half,
    }));
};

const KNOB = { clear: 0.36, cover: 0.3, rock: RED_ROCK } as const;
const MOUTH = { clear: 0.42, cover: 0.62, rock: RED_ROCK, blunt: true } as const;
const CAVE = { clear: 0.32, margin: 0.06, rock: RED_ROCK, blunt: true } as const;

export const TUNNELS = {
    // The two knobs that the middle lane runs through
    west: { ...KNOB, points: onRoad(RACE, RACE_TUNNELS.west), walls: [0.26, 0.24], seed: 3 },
    east: { ...KNOB, points: onRoad(RACE, RACE_TUNNELS.east), walls: [0.24, 0.4], seed: 5 },
    // Below the upper straight, whose deck lies on top of it
    under: {
        ...MOUTH,
        points: onRoad(RACE, RACE_TUNNELS.under),
        clear: 0.36,
        cover: 0.2,
        walls: [0.4, 0.34],
        seed: 7,
    },
    // Both ends of the race road, in the range
    out: {
        ...MOUTH,
        points: pastEnd(onRoad(RACE, RACE_TUNNELS.out), 'first'),
        walls: [0.42, 0.3],
        closed: 'first',
        seed: 9,
    },
    home: {
        ...MOUTH,
        points: pastEnd(onRoad(RACE, RACE_TUNNELS.home), 'last'),
        walls: [0.36, 0.34],
        closed: 'last',
        seed: 12,
    },
    // The caves of the winding road
    cave: {
        ...CAVE,
        points: pastEnd(onRoad(SCENIC, SCENIC_TUNNELS.cave), 'first'),
        cover: 0.5,
        walls: [0.2, 0.24],
        closed: 'first',
        seed: 15,
    },
    block: {
        ...CAVE,
        points: onRoad(SCENIC, SCENIC_TUNNELS.block),
        cover: 0.55,
        walls: [0.18, 0.4],
        seed: 17,
    },
    exit: {
        ...CAVE,
        points: pastEnd(onRoad(SCENIC, SCENIC_TUNNELS.exit), 'last'),
        cover: 0.5,
        walls: [0.3, 0.22],
        closed: 'last',
        seed: 19,
    },
} as const satisfies Readonly<Record<string, Tunnel>>;

// The arch of rock over the walk from San Fransokyo Square, which frames Willy's Butte.
const ARCH_FROM = new Vector3(-6.26, 0, 42.31);
const ARCH_TO = new Vector3(-6.58, 0, 42.01);
export const ENTRANCE_ARCH: Tunnel = {
    points: Array.from({ length: 4 }, (_, i) => {
        const ahead = ARCH_TO.clone().sub(ARCH_FROM).normalize();
        return {
            at: ARCH_FROM.clone().lerp(ARCH_TO, i / 3),
            side: new Vector3(-ahead.z, 0, ahead.x),
            half: 0.6,
        };
    }),
    clear: 0.92,
    margin: 0,
    walls: [0.85, 0.62],
    cover: 0.36,
    rock: RED_ROCK,
    lining: 'rock',
    seed: 27,
};

type Ring = readonly Vector3[];

function ringOf(
    count: number,
    [x, z]: Spot,
    y: number,
    radius: (angle: number, i: number) => number,
): Ring {
    return Array.from({ length: count + 1 }, (_, i) => {
        const angle = ((i % count) / count) * Math.PI * 2;
        const reach = radius(angle, i % count);
        return new Vector3(x + Math.cos(angle) * reach, y, z + Math.sin(angle) * reach);
    });
}

const lid = (ring: Ring, top: Vector3): Face[] => rows([ring, ring.map(() => top)]);

export const RADIATOR_CAP: Spot = [7.85, 45.4];
const CAP_ROCK: Strata = {
    bands: [
        [0.3, '#b56e4c'],
        [0.55, '#cc8f6a'],
        [0.75, '#b97553'],
        [1, '#d6a47c'],
        [1.15, '#c08260'],
        [1.4, '#dbb28e'],
        [9, '#d8a882'],
    ],
    ledge: '#d9ac86',
};

// A round butte like the cap of a radiator: a ringed drum, a sunken floor and one blade across it.
function addRadiatorCap(put: Put): void {
    const paint = strataPaint(CAP_ROCK);
    const sides = 26;
    const worn = (radius: number, level: number) => (_: number, i: number) =>
        radius * (0.94 + 0.1 * hash(i, 51) + 0.03 * hash(i, level));
    const walls = [
        [0, 1.42],
        [0.25, 1.3],
        [0.5, 1.2],
        [0.58, 1.06],
        [0.8, 1.02],
        [0.86, 1.1],
        [1.02, 1.08],
        [1.08, 0.98],
        [1.42, 0.96],
        [1.5, 0.9],
        [1.46, 0.8],
        [1.16, 0.78],
    ].map(([y = 0, radius = 1], level) => ringOf(sides, RADIATOR_CAP, y, worn(radius, level)));
    const [x, z] = RADIATOR_CAP;
    const floor = lid(walls.at(-1) ?? [], new Vector3(x, 1.16, z));
    put(painted(rows(walls), paint), 'painted', [0, 0, 0]);
    const sand = new Color('#cbbfae');
    put(
        painted(floor, () => sand),
        'painted',
        [0, 0, 0],
    );
    const blade = [
        [1.1, 0.19, 0.92],
        [1.6, 0.17, 0.92],
        [1.75, 0.12, 0.84],
        [2.02, 0.1, 0.62],
        [2.06, 0.05, 0.4],
    ].map(([y = 0, wide = 0, long = 0], level) =>
        ringOf(14, [x - 0.08, z], y, (angle, i) => {
            const reach = 1 / Math.hypot(Math.cos(angle) / wide, Math.sin(angle) / long);
            return reach * (0.92 + 0.16 * hash(i, level + 61));
        }),
    );
    const crown = lid(blade.at(-1) ?? [], new Vector3(x - 0.08, 2.08, z));
    put(painted([...rows(blade), ...crown], paint), 'painted', [0, 0, 0]);
}

// Willy's Butte: the outline of its flat top, long and pointed towards the west.
const WILLY: Spot = [-4.12, 45.14];
const WILLY_TOP: readonly Spot[] = [
    [0.55, -0.06],
    [0.5, 0.2],
    [0.3, 0.32],
    [0, 0.34],
    [-0.35, 0.3],
    [-0.75, 0.2],
    [-1.12, 0.09],
    [-1.42, 0],
    [-1.12, -0.12],
    [-0.75, -0.21],
    [-0.35, -0.29],
    [0, -0.32],
    [0.3, -0.29],
    [0.5, -0.2],
];
// How far each ledge has grown from the neck towards the top, by its height.
const WILLY_LEDGES = [
    [0.98, 0],
    [1.06, 0.1],
    [1.08, 0.24],
    [1.2, 0.3],
    [1.23, 0.46],
    [1.36, 0.52],
    [1.39, 0.7],
    [1.52, 0.76],
    [1.56, 0.96],
    [1.8, 1],
    [1.88, 0.95],
] as const;
const WILLY_ROCK: Strata = {
    bands: [
        [0.5, '#cba888'],
        [0.74, '#b8653f'],
        [0.86, '#a65a3c'],
        [1.08, '#c4744c'],
        [1.2, '#b8653f'],
        [1.37, '#cf8a5a'],
        [1.54, '#c07a50'],
        [9, '#d8b48a'],
    ],
    ledge: '#dcbd98',
};

function addWillysButte(put: Put): void {
    const [x, z] = WILLY;
    const neck = 0.24;
    const mound = [
        [0, 0.86],
        [0.24, 0.62],
        [0.48, 0.38],
        [0.52, 0.31],
        [0.72, 0.27],
        [0.76, neck + 0.05],
        [0.98, neck],
    ].map(([y = 0, radius = 0], level) =>
        [...WILLY_TOP, WILLY_TOP[0]].map((_, i) => {
            const turn = ((i % WILLY_TOP.length) / WILLY_TOP.length) * Math.PI * 2 - 0.1;
            const reach = radius * (0.9 + 0.2 * hash(i % WILLY_TOP.length, level + 71));
            return new Vector3(x + Math.cos(turn) * reach, y, z + Math.sin(turn) * reach);
        }),
    );
    const cap = WILLY_LEDGES.slice(1).map(([y, share], level) =>
        [...WILLY_TOP, WILLY_TOP[0] ?? [0, 0]].map(([dx, dz], i) => {
            const spread = share * (0.96 + 0.07 * hash(i % WILLY_TOP.length, level + 81));
            const start = mound.at(-1)?.[i] ?? new Vector3(x, y, z);
            // The long tip only grows out near the top
            const out = dx < -0.4 ? spread ** 1.5 : spread;
            return new Vector3(
                start.x + (x + dx - start.x) * out,
                // The top rises gently towards the tip
                y + (dx < 0 ? -dx * 0.05 * share : 0),
                start.z + (z + dz - start.z) * spread,
            );
        }),
    );
    const top = lid(cap.at(-1) ?? [], new Vector3(x - 0.2, 1.9, z));
    const faces = [...rows([...mound, ...cap]), ...top];
    put(painted(faces, strataPaint(WILLY_ROCK)), 'painted', [0, 0, 0]);
}

// Low humps of red rock and loose boulders, as x, z and size.
const BOULDERS: readonly (readonly [number, number, number])[] = [
    // Beside the pool in the west gorge
    [-7.55, 48.62, 0.17],
    [-7.42, 48.86, 0.13],
    [-7.5, 50.42, 0.2],
    [-7.22, 50.66, 0.18],
    // Beside the bottle-cap spring
    [1.62, 48.24, 0.09],
    [-6.86, 50.7, 0.15],
    [-6.45, 50.32, 0.13],
    [-6.62, 49.62, 0.08],
    // The infield
    [-5.55, 44.05, 0.15],
    [-5.8, 44.4, 0.12],
    [-3, 44.75, 0.2],
    [-2.7, 44.9, 0.14],
    [-1.8, 45.2, 0.22],
    [-1.45, 45.35, 0.15],
    [-0.4, 45.6, 0.2],
    [-0.05, 45.75, 0.13],
    [0.9, 46, 0.16],
    [-2.9, 45.8, 0.14],
    [-2.2, 45.9, 0.1],
    [1.6, 46.3, 0.12],
    // Beside the walk to the entrance arch and the middle of the upper straight
    [-3.4, 43.2, 0.1],
    [-1.75, 43.7, 0.14],
    [-0.5, 44.1, 0.15],
    [0.4, 44.35, 0.12],
    // Inside the loop, and between it and the queue
    [6.45, 44.95, 0.09],
    [9.15, 45.9, 0.1],
    [9.05, 44.55, 0.12],
    [6.75, 46.35, 0.13],
    [7.05, 46.5, 0.1],
    [5.05, 45.6, 0.18],
    [4.85, 45.3, 0.12],
    [5.25, 45.05, 0.1],
    // Between the two lanes that leave the range, and at the foot of its eastern half
    [5.62, 48.4, 0.12],
    [5.66, 48.95, 0.1],
    [5.6, 49.7, 0.11],
    [5.52, 50.3, 0.1],
    [7.15, 49.4, 0.26],
    [7.4, 48.75, 0.22],
    [7.05, 50.1, 0.22],
    [7.85, 48.5, 0.2],
    [8.35, 48.35, 0.17],
    [6.95, 50.8, 0.2],
    [8.6, 48.55, 0.24],
    [9.5, 48, 0.2],
    [10.35, 47, 0.18],
    [6.75, 51.4, 0.2],
    // The rubble along the southern wall
    [-2.4, 50.35, 0.16],
    [-1.6, 50.3, 0.2],
    [-0.7, 50.35, 0.17],
    [0.2, 50.3, 0.22],
    [1.1, 50.35, 0.16],
    [2, 50.4, 0.2],
    [2.75, 50.55, 0.17],
    [3.1, 51.1, 0.2],
    [3.35, 51.6, 0.16],
];

// The rock between the two mouths of the race road.
const ISLAND: Spot = [4.6, 52.28];

function addIsland(put: Put): void {
    const walls = [
        [0, 0.21],
        [0.3, 0.19],
        [0.6, 0.16],
        [0.95, 0.1],
    ].map(([y = 0, radius = 0], level) =>
        ringOf(9, ISLAND, y, (_, i) => radius * (0.85 + 0.3 * hash(i, level + 91))),
    );
    const faces = [
        ...rows(walls),
        ...lid(walls.at(-1) ?? [], new Vector3(ISLAND[0], 1, ISLAND[1])),
    ];
    put(painted(faces, strataPaint(RED_ROCK)), 'painted', [0, 0, 0]);
}

const FALLS = ['#eef4f5', '#cfe0e6', '#b4ccd6'].map((colour) => new Color(colour));

// The waterfall in the west gorge, in two leaps over a ledge.
export function addWaterfall(put: Put): void {
    const lines = [
        [0.9, -0.24],
        [0.86, 0.06],
        [0.52, 0.16],
        [0.47, 0.28],
        [0.02, 0.36],
    ].map(([y = 0, out = 0], row) =>
        Array.from({ length: 6 }, (_, i) => {
            const across = (i / 5 - 0.5) * (0.42 + row * 0.03);
            const ripple = 0.03 * drift(i * 2.1, row + 5);
            return new Vector3(-7.62 + out + ripple, y, 50.02 + across);
        }),
    );
    const paint: FacePaint = (_, __, dice) =>
        FALLS[Math.floor(dice * FALLS.length)] ?? new Color('#ffffff');
    put(painted(rows(lines), paint), 'painted', [0, 0, 0]);
}

export function addOrnamentValley(put: Put): void {
    addRadiatorCap(put);
    addWillysButte(put);
    addIsland(put);
    addWaterfall(put);
    Object.values(TUNNELS).forEach((tunnel) => addTunnel(put, tunnel));
    addTunnel(put, ENTRANCE_ARCH);
    BOULDERS.forEach(([x, z, size]) => addBoulder(put, [x, z], size, SALMON));
}

const flatRing = (x: number, z: number, radius: number): Flat => circle(x, z, radius);

export const valleyFootprints = (): readonly Flat[] => [
    flatRing(...RADIATOR_CAP, 1.5),
    flatRing(...WILLY, 0.95),
    flatRing(...ISLAND, 0.24),
    ...[...Object.values(TUNNELS), ENTRANCE_ARCH].flatMap(tunnelFootprints),
    ...BOULDERS.map(([x, z, size]) => flatRing(x, z, size)),
];

// Under the overhang of Willy's Butte and the rock over the roads and the walk.
export const valleyRoofs = (): readonly Flat[] => [
    WILLY_TOP.flatMap(([dx, dz]) => [WILLY[0] + dx, WILLY[1] + dz]),
    ...[...Object.values(TUNNELS), ENTRANCE_ARCH].map(({ points, margin = 0.05 }: Tunnel) => {
        const edge = (way: 1 | -1) =>
            points.map(({ at, side, half }) =>
                at.clone().addScaledVector(side, way * (half + margin)),
            );
        return [...edge(1), ...edge(-1).toReversed()].flatMap(({ x, z }) => [x, z]);
    }),
];
