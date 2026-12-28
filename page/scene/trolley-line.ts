import { CatmullRomCurve3, MathUtils, Vector3, type Vector3Tuple } from 'three';

type Spot = readonly [x: number, z: number];

// The Red Car Trolley's track: down the street, round the circle and along the boulevard.
const STOPS: readonly Spot[] = [
    [-1.62, 5.8],
    [-1.13, 6.34],
    [-0.71, 6.8],
    [-0.3, 7.23],
    [0.05, 7.64],
    [0.28, 8.1],
    [0.39, 8.65],
    [0.43, 9.54],
    [0.42, 11.04],
    [0.34, 12.41],
    [0.22, 13.08],
    [-0.02, 13.68],
    [-0.4, 14.13],
    [-0.88, 14.42],
    [-1.5, 14.57],
    [-2.25, 14.63],
    [-2.88, 14.87],
    [-3.28, 15.22],
    [-3.52, 15.68],
    [-3.61, 16.22],
    [-3.54, 16.74],
    [-3.31, 17.21],
    [-2.93, 17.58],
    [-2.45, 17.8],
    [-1.92, 17.88],
    [-1.4, 17.79],
    [-0.97, 17.57],
    [-0.65, 17.24],
    [-0.36, 16.88],
    [-0.04, 16.54],
    [0.32, 16.3],
    [0.8, 16.15],
    [1.6, 16.12],
    [4, 16.12],
    [7.1, 16.12],
    [9.3, 16.1],
    [10.4, 15.94],
    [12.4, 15.9],
    [14.4, 15.92],
    [15.46, 16],
    [16.12, 16.11],
    [16.64, 16.38],
    [17.08, 16.82],
    [17.35, 17.34],
    [17.46, 18],
    [17.46, 19.4],
    [17.46, 21.7],
];
// The second track of the boulevard's passing place, where no car runs now.
const PASSING: readonly Spot[] = [
    [9.3, 16.1],
    [10.4, 16.28],
    [12.4, 16.32],
    [14.2, 16.28],
    [15.46, 16],
];

export const TROLLEY = { length: 1.2, width: 0.3, height: 0.44 } as const;
export const WIRE_HEIGHT = 0.63;
// The wire dips under the bridge at the gates, and hangs clear of the parades' floats beyond it.
export const wireHigh = (z: number): number =>
    MathUtils.lerp(WIRE_HEIGHT, 0.93, MathUtils.smoothstep(z, 10.4, 12.6));
export const RAIL_GAUGE = 0.14;

const curveOf = (spots: readonly Spot[]) =>
    new CatmullRomCurve3(
        spots.map(([x, z]) => new Vector3(x, 0, z)),
        false,
        'centripetal',
    );
export const PASSING_TRACK = curveOf(PASSING);
export const TROLLEY_CURVE = curveOf(STOPS);
TROLLEY_CURVE.arcLengthDivisions = 1700;
export const TROLLEY_LENGTH = TROLLEY_CURVE.getLength();

// The middle of the one car that is left, which has stood by Oswald's since the line closed in 2025.
export const TROLLEY_STANDS = TROLLEY.length / 2 + 0.05;

export interface Way {
    getPointAt(share: number, target?: Vector3): Vector3;
    getTangentAt(share: number, target?: Vector3): Vector3;
}

const PARKED: Way = {
    getPointAt: (_, target) => TROLLEY_CURVE.getPointAt(TROLLEY_STANDS / TROLLEY_LENGTH, target),
    getTangentAt: (_, target) =>
        TROLLEY_CURVE.getTangentAt(TROLLEY_STANDS / TROLLEY_LENGTH, target),
};

export interface TrolleyBox {
    readonly way: Way;
    readonly seat: Vector3Tuple;
    readonly size: Vector3Tuple;
    readonly colour: string;
    // How far it leans back from level, for the pole that reaches up to the wire.
    readonly lean?: number;
}

const [RED, DARK, GLASS, ROOF] = ['#a8302c', '#2b2624', '#33403f', '#e4d9bd'];
const { length: LONG, width: WIDE } = TROLLEY;
const POLE = { from: [0.41, -0.05], to: [WIRE_HEIGHT - 0.004, -0.5] } as const;

type Part = Omit<TrolleyBox, 'way'>;

function poleBox(): Part {
    const [rise, run] = [POLE.to[0] - POLE.from[0], POLE.to[1] - POLE.from[1]];
    return {
        seat: [0, (POLE.from[0] + POLE.to[0]) / 2, (POLE.from[1] + POLE.to[1]) / 2],
        size: [0.012, 0.012, Math.hypot(rise, run)],
        colour: DARK,
        lean: Math.atan2(rise, -run),
    };
}

const PILLARS = [-0.46, -0.3, -0.15, 0, 0.15, 0.3, 0.46].map((share): Part => ({
    seat: [0, 0.27, share * LONG],
    size: [WIDE * 0.94, 0.12, 0.028],
    colour: RED,
}));
const PARTS: readonly Part[] = [
    { seat: [0, 0.045, 0], size: [WIDE * 0.72, 0.066, LONG * 0.8], colour: DARK },
    { seat: [0, 0.145, 0], size: [WIDE * 0.94, 0.14, LONG * 0.95], colour: RED },
    { seat: [0, 0.27, 0], size: [WIDE * 0.9, 0.12, LONG * 0.93], colour: GLASS },
    ...PILLARS,
    { seat: [0, 0.215, 0], size: [WIDE * 0.96, 0.014, LONG * 0.96], colour: '#d9b45a' },
    { seat: [0, 0.34, 0], size: [WIDE * 0.95, 0.025, LONG * 0.95], colour: RED },
    { seat: [0, 0.366, 0], size: [WIDE, 0.028, LONG], colour: ROOF },
    { seat: [0, 0.4, 0], size: [WIDE * 0.6, 0.045, LONG * 0.84], colour: '#d3c6a4' },
    { seat: [0, 0.085, 0], size: [WIDE * 0.7, 0.05, LONG * 0.99], colour: RED },
    poleBox(),
];

export const trolleyBoxes = (): readonly TrolleyBox[] =>
    PARTS.map((part) => ({ ...part, way: PARKED }));
