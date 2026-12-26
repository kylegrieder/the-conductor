import { CatmullRomCurve3, Vector3 } from 'three';

type Stop = readonly [x: number, z: number, y: number, half: number];

// The race road, from one mouth in the range to the other, with the height of its deck.
const RACE_STOPS: readonly Stop[] = [
    [3.6, 52.55, 0.1, 0.34],
    [4.05, 52.05, 0.1, 0.34],
    [4.6, 51.2, 0.12, 0.34],
    [5, 50.2, 0.16, 0.34],
    [5.08, 49.2, 0.24, 0.35],
    [4.85, 48.3, 0.34, 0.35],
    [4.2, 47.55, 0.44, 0.36],
    [3.2, 47.12, 0.5, 0.36],
    [2, 47.08, 0.51, 0.36],
    [1, 47.05, 0.47, 0.36],
    [0, 47, 0.43, 0.36],
    [-1.5, 46.9, 0.4, 0.35],
    [-2.2, 46.6, 0.38, 0.35],
    [-3, 46.55, 0.36, 0.34],
    [-4, 46.45, 0.34, 0.32],
    [-5, 46.35, 0.32, 0.31],
    [-5.9, 46, 0.31, 0.3],
    [-6.5, 45.4, 0.31, 0.3],
    [-6.75, 44.7, 0.32, 0.3],
    [-6.55, 44, 0.33, 0.3],
    [-6, 43.45, 0.35, 0.31],
    [-5.2, 43.3, 0.37, 0.34],
    [-4.2, 43.55, 0.39, 0.36],
    [-3, 43.95, 0.43, 0.37],
    [-1, 44.65, 0.52, 0.38],
    [0, 44.95, 0.58, 0.39],
    [1, 45.25, 0.65, 0.4],
    [3, 45.85, 0.74, 0.42],
    [5, 46.55, 0.8, 0.44],
    [6, 46.9, 0.83, 0.44],
    [7, 47.25, 0.86, 0.42],
    [8, 47.35, 0.88, 0.37],
    [9, 47, 0.88, 0.35],
    [9.7, 46.2, 0.84, 0.35],
    [9.93, 45.2, 0.78, 0.35],
    [9.65, 44.2, 0.68, 0.35],
    [8.95, 43.4, 0.56, 0.35],
    [7.85, 43.12, 0.44, 0.35],
    [6.75, 43.45, 0.33, 0.35],
    [6.05, 44.2, 0.24, 0.35],
    [5.78, 45.2, 0.17, 0.35],
    [5.8, 46.2, 0.13, 0.35],
    [5.9, 46.9, 0.12, 0.35],
    [6.1, 48, 0.12, 0.34],
    [6.25, 49, 0.12, 0.34],
    [6.22, 50, 0.12, 0.34],
    [5.9, 51, 0.12, 0.34],
    [5.4, 51.9, 0.11, 0.34],
    [5.1, 52.6, 0.1, 0.34],
    [4.9, 53.1, 0.1, 0.34],
];

const SLOW = 0.17;
// The winding road that cars take before the race, from one cave to another.
const SCENIC_STOPS: readonly Stop[] = [
    [-3.2, 49.41, 0.12, SLOW],
    [-3.7, 49.4, 0.12, SLOW],
    [-4.6, 49.45, 0.14, SLOW],
    [-5.4, 49.45, 0.17, SLOW],
    [-5.85, 49.2, 0.2, SLOW],
    [-5.85, 48.8, 0.22, SLOW],
    [-5.5, 48.5, 0.24, SLOW],
    [-4.7, 48.6, 0.26, SLOW],
    [-4.25, 48.3, 0.28, SLOW],
    [-4.2, 47.75, 0.3, SLOW],
    [-4.7, 47.4, 0.3, SLOW],
    [-5.3, 47.55, 0.3, SLOW],
    [-5.9, 47.3, 0.29, SLOW],
    [-6.3, 47.15, 0.28, SLOW],
    [-6.7, 47.4, 0.27, SLOW],
    [-6.9, 48, 0.25, SLOW],
    [-7, 48.5, 0.23, SLOW],
    [-6.9, 49.1, 0.21, SLOW],
    [-6.4, 49.7, 0.18, SLOW],
    [-5.9, 50.15, 0.16, SLOW],
    [-5.2, 50.25, 0.14, SLOW],
    [-4.6, 50.05, 0.13, SLOW],
    [-4.1, 50, 0.12, SLOW],
    [-3.6, 50.14, 0.12, SLOW],
    [-3.25, 50.18, 0.12, SLOW],
];

export interface Road {
    readonly curve: CatmullRomCurve3;
    readonly length: number;
    // Half the width of its asphalt, by the share of its length.
    halfAt(share: number): number;
}

function roadOf(stops: readonly Stop[]): Road {
    const curve = new CatmullRomCurve3(
        stops.map(([x, z, y]) => new Vector3(x, y, z)),
        false,
        'centripetal',
    );
    curve.arcLengthDivisions = 1500;
    return {
        curve,
        length: curve.getLength(),
        halfAt(share) {
            const at = curve.getUtoTmapping(share, 0) * (stops.length - 1);
            const [from, to] = [stops[Math.floor(at)], stops[Math.ceil(at)]];
            if (!from || !to) return SLOW;
            return from[3] + (to[3] - from[3]) * (at % 1);
        },
    };
}

export const RACE = roadOf(RACE_STOPS);
export const SCENIC = roadOf(SCENIC_STOPS);

export interface RoadPoint {
    readonly at: Vector3;
    // The level direction to the right of the way the cars drive.
    readonly side: Vector3;
    readonly half: number;
    readonly along: number;
}

export function roadPoint({ curve, length, halfAt }: Road, along: number): RoadPoint {
    const share = Math.min(1, Math.max(0, along / length));
    const ahead = curve.getTangentAt(share);
    return {
        at: curve.getPointAt(share),
        side: new Vector3(-ahead.z, 0, ahead.x).normalize(),
        half: halfAt(share),
        along,
    };
}

export function roadPoints(road: Road, gap: number, from = 0, to = road.length): RoadPoint[] {
    const count = Math.max(1, Math.round((to - from) / gap));
    return Array.from({ length: count + 1 }, (_, i) =>
        roadPoint(road, from + ((to - from) * i) / count),
    );
}

export type Span = readonly [from: number, to: number];

// How far along a road the place nearest to a spot is, for roads that pass the same spot twice.
function alongAt(road: Road, x: number, z: number, after = 0): number {
    const near = roadPoints(road, 0.05, after)
        .map(({ at, along }) => ({ along, away: Math.hypot(at.x - x, at.z - z) }))
        .reduce((best, next) => (next.away < best.away ? next : best));
    return near.along;
}

const spanOf = (
    road: Road,
    from: readonly [number, number],
    to: readonly [number, number],
    after = 0,
): Span => [alongAt(road, ...from, after), alongAt(road, ...to, after)];

const AFTER_HAIRPIN = alongAt(RACE, -6.75, 44.7);
const AFTER_LOOP = alongAt(RACE, 7.85, 43.12);

// Where the road leaves the ground, over the queue twice and then over itself.
export const TRUSS = spanOf(RACE, [2.12, 45.59], [3.92, 46.17], AFTER_HAIRPIN);
export const QUEUE_SPAN = spanOf(RACE, [3.02, 47.1], [1.42, 47.07]);
export const CROSSING = spanOf(RACE, [5.02, 46.56], [6.95, 47.24], AFTER_HAIRPIN);
export const SPANS: readonly Span[] = [TRUSS, QUEUE_SPAN, CROSSING];

// Where rock closes over the roads.
export const RACE_TUNNELS = {
    west: spanOf(RACE, [-1.42, 46.92], [-2.14, 46.63]),
    east: spanOf(RACE, [0.82, 47.05], [-0.68, 46.97]),
    under: spanOf(RACE, [5.79, 46.12], [5.98, 47.4], AFTER_LOOP),
    out: [0, alongAt(RACE, 4.42, 51.52)] as Span,
    home: [alongAt(RACE, 5.42, 51.86, AFTER_LOOP), RACE.length] as Span,
} as const;
export const SCENIC_TUNNELS = {
    cave: [0, alongAt(SCENIC, -3.75, 49.4)] as Span,
    block: spanOf(SCENIC, [-6.18, 47.18], [-6.88, 47.86]),
    exit: [alongAt(SCENIC, -3.75, 50.1, 8), SCENIC.length] as Span,
} as const;

export interface RoadCar {
    readonly road: Road;
    readonly offset: number;
    // How far to the right of the middle of the road it drives.
    readonly aside: number;
    readonly colour: string;
}

const PAIRS = 5;
const LANE = 0.17;
export const RACE_SPEED = 1.5;
export const SCENIC_SPEED = 0.5;
const COLOURS = ['#c0282c', '#2e6fb0', '#e2b13a', '#3c8a52', '#3f97a5', '#8e4a86'] as const;
const colourOf = (i: number) => COLOURS[i % COLOURS.length] ?? COLOURS[0];

export const ROAD_CARS: readonly RoadCar[] = [
    ...Array.from({ length: PAIRS }).flatMap((_, i) =>
        [LANE, -LANE].map((aside, lane) => ({
            road: RACE,
            // Neither car of a race is ever quite level with the other
            offset: (RACE.length * i) / PAIRS + lane * 0.12 * (i % 2 ? 1 : -1),
            aside,
            colour: colourOf(i * 2 + lane),
        })),
    ),
    ...Array.from({ length: 4 }, (_, i) => ({
        road: SCENIC,
        offset: (SCENIC.length * i) / 4,
        aside: 0,
        colour: colourOf(i * 5 + 3),
    })),
];

// The room that one car takes up.
export const CAR = { width: 0.17, height: 0.16, length: 0.4 } as const;
