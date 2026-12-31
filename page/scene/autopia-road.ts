import { CatmullRomCurve3, Vector3 } from 'three';

import type { Flat } from '../map/types';
import type { Road } from './racers-road';

type Stop = readonly [x: number, z: number, y?: number];

const [LEVEL, ARC_STEPS] = [0.03, 2400];
export const HALF_ROAD = 0.22;
// How far each lane's guide rail runs from the middle of the road.
export const LANE = 0.105;

// Traced from an aerial photograph and fitted between the posts of the lines overhead.
const LONG_STOPS: readonly Stop[] = [
    [27.4, -39.85],
    [26.4, -39.4],
    [25.2, -39.22],
    [24.5, -39.5],
    [24.35, -40.1],
    [24.9, -40.7],
    [25.9, -41.2],
    [26.6, -42],
    [26.77, -43.2],
    [26.4, -44.4],
    [25.96, -45.5],
    [26.09, -46.89],
    [25.79, -48.47],
    [24.8, -49],
    [24, -48.5],
    [23.6, -47.75],
    [22.8, -47.2],
    [21.7, -46.98],
    [21, -46.52],
    [19.6, -46.3],
    [18.2, -46.2],
    [17.3, -46.3],
    [16.85, -46.9],
    [16.7, -47.6],
    [16.45, -48.4],
    [16.8, -49.1],
    [17.6, -49.35],
    [18.8, -48.95],
    [20.2, -48.05],
    [21.3, -47.56],
    [22.2, -47.7],
    [22.9, -48.2],
    [23.35, -49.2],
    [23.45, -50.2],
    [23.4, -51.05],
    [23.05, -51.85],
    [22.45, -52.45],
    [22.2, -53.2],
    [22.6, -54.25],
    [23.89, -54.62],
    [25.12, -54.07],
    [25.85, -53.05],
    [25.67, -51.87],
    [26.13, -50.95],
    [27.2, -50.6],
    [27.9, -50.15],
    [28, -49.3],
    [27.65, -48.7],
    [27.52, -47.65],
    [27.77, -46.74],
    [27.35, -45.6],
    [27.35, -44.6],
    [27.98, -43.47],
    [28.59, -42.28],
    [28.6, -41.6],
    [28.2, -40.5],
];
// A figure of eight that crosses over itself on a bridge.
const EIGHT_STOPS: readonly Stop[] = [
    [15.68, -50.49],
    [15.42, -51.2],
    [15.6, -52.1],
    [16.12, -52.58],
    [17.09, -52.54, 0.1],
    [17.98, -51.99, 0.22],
    [18.81, -50.93, 0.34],
    [19.48, -49.99, 0.36],
    [20.12, -49.08, 0.25],
    [20.89, -48.62, 0.1],
    [21.79, -48.71],
    [22.6, -49.2],
    [22.75, -50],
    [22.39, -51.08],
    [21.64, -51.26],
    [20.64, -50.72],
    [19.48, -50.1],
    [18.15, -49.98],
    [16.64, -50.06],
];

function loopOf(stops: readonly Stop[]): Road {
    const curve = new CatmullRomCurve3(
        stops.map(([x, z, y = LEVEL]) => new Vector3(x, y, z)),
        true,
        'centripetal',
    );
    curve.arcLengthDivisions = ARC_STEPS;
    return { curve, length: curve.getLength(), halfAt: () => HALF_ROAD };
}

export const LONG_ROAD = loopOf(LONG_STOPS);
export const EIGHT_ROAD = loopOf(EIGHT_STOPS);
export const AUTOPIA_ROADS: readonly Road[] = [LONG_ROAD, EIGHT_ROAD];
export const BRIDGE_AT = [19.45, -50.05] as const;

export interface AutopiaCar {
    readonly road: Road;
    readonly offset: number;
    // The share of the road where it queues at the station while the ride is closed.
    readonly rest?: number;
    readonly aside: number;
    readonly colour: string;
}
export const AUTOPIA_SPEED = 0.42;
// The long road starts beside the station, and there is no room there for the cars of the other.
const [AT_STATION, NOSE_TO_TAIL] = [1.2, 0.3];
const COLOURS = ['#c8372f', '#f2f0ea', '#2f6fb5', '#7fb83e', '#e2762b', '#e6bd35'] as const;

// Every car drives at one speed, so those in a lane never close up on each other.
const carsOn = (road: Road, perLane: number): readonly AutopiaCar[] =>
    [-LANE, LANE].flatMap((aside, lane) =>
        Array.from({ length: perLane }, (_, i) => ({
            road,
            offset: (road.length * (i + lane * 0.37)) / perLane,
            ...(road === LONG_ROAD && { rest: (AT_STATION - i * NOSE_TO_TAIL) / road.length }),
            aside,
            colour: COLOURS[(i * 5 + lane * 2) % COLOURS.length] ?? COLOURS[0],
        })),
    );
export const AUTOPIA_CARS: readonly AutopiaCar[] = [
    ...carsOn(LONG_ROAD, 9),
    ...carsOn(EIGHT_ROAD, 3),
];
// The room that one car takes up.
export const AUTOPIA_CAR = { width: 0.13, height: 0.13, length: 0.25 } as const;

const alongside = ({ curve }: Road, share: number, aside: number): readonly [number, number] => {
    const at = curve.getPointAt(share % 1);
    const ahead = curve.getTangentAt(share % 1);
    const flat = Math.hypot(ahead.x, ahead.z);
    return [at.x - (ahead.z / flat) * aside, at.z + (ahead.x / flat) * aside];
};

// The roads in short pieces, which nobody walks across and nothing grows on.
export function autopiaRoadFootprints(): readonly Flat[] {
    const half = HALF_ROAD + 0.03;
    return AUTOPIA_ROADS.flatMap((road) => {
        const count = Math.ceil(road.length / 0.45);
        return Array.from({ length: count }, (_, i): Flat => {
            const [from, to] = [i / count, (i + 1.05) / count];
            return [
                ...alongside(road, from, -half),
                ...alongside(road, to, -half),
                ...alongside(road, to, half),
                ...alongside(road, from, half),
            ];
        });
    });
}
