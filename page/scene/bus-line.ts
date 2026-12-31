import { CatmullRomCurve3, Vector3 } from 'three';

import type { ResortMap, Street } from '../map/types';
import { BUS_ROUTES, type BusKind, type BusRoute, type Spot } from './bus-routes';
import { evenPace } from './even-pace';
import { points } from './outline';
import { beside, bridges, LANE } from './streets';

export const BUS_SIZE: Readonly<
    Record<BusKind, { readonly length: number; readonly width: number; readonly height: number }>
> = {
    shuttle: { length: 0.74, width: 0.23, height: 0.31 },
    coach: { length: 1.2, width: 0.26, height: 0.33 },
};

// Seconds from one bus to the next, and how many go by before the routes come round again.
export const HEADWAY = 14;
const TURNS = 6;
const PERIOD = HEADWAY * TURNS;
// Starts the scene off with buses at their stops, for those who ask for less motion.
const HEAD_START = 40;
const CRUISE = 1.4;
const YARD_SPEED = 0.85;
const PICK_UP = 0.35;
const SWING = 0.4;
const STEP = 0.1;
// Between the two big roads that cross the boulevard, whose traffic never stops for anything.
const REACH = { north: -97, south: 61.6 } as const;
const FADE = 5;
const [KERB_LANE, YARD] = [0.05, 0.01];

export interface BusLine {
    readonly route: BusRoute;
    // Places every STEP along the whole way.
    readonly path: readonly Vector3[];
    readonly length: number;
    // When a bus reaches each place, and when it leaves again.
    readonly arrives: readonly number[];
    readonly leaves: readonly number[];
    // When it turns off the boulevard.
    readonly turnsIn: number;
    readonly wait: number;
    readonly buses: number;
}
export interface BusPlace {
    readonly at: Vector3;
    readonly ahead: Vector3;
    // Buses grow in and shrink away far down the boulevard, as the cars do.
    readonly size: number;
}

// The side of Harbor Boulevard that runs south past the resort.
export const busStreet = ({ streets }: Pick<ResortMap, 'streets'>): Street | undefined =>
    streets.find(({ kind, oneWay, line }) => {
        const corners = points(line);
        const first = corners.findIndex(({ y }) => y > -13);
        const x = corners[first]?.x ?? 0;
        return kind === 'avenue' && oneWay && first > 0 && x > 32.5 && x < 33.5;
    });

function kerbLane(map: BusMap, street: Street): Vector3[] {
    const rise = bridges(map);
    const lane = beside(points(street.line), ((street.lanes - 1) / 2) * LANE);
    const corners = lane.map(({ x, y }) => new Vector3(x, 0, y));
    return Array.from({ length: Math.ceil(REACH.south - REACH.north) + 1 }, (_, i) => {
        const z = Math.min(REACH.north + i, REACH.south);
        const next = Math.max(
            corners.findIndex((corner) => corner.z >= z),
            1,
        );
        const [a, b] = [corners[next - 1], corners[next]];
        if (!a || !b) throw new Error(`The buses' street does not reach ${z}`);
        const x = a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z || 1);
        return new Vector3(x, KERB_LANE + rise(x, z), z);
    });
}

function pathOf(lane: readonly Vector3[], off: readonly Spot[]): readonly Vector3[] {
    const [first, last] = [off[0]?.[1] ?? 0, off.at(-1)?.[1] ?? 0];
    const yard = off.map(([x, z], i) => {
        const beside = i === 0 || i === off.length - 1;
        return new Vector3(x, beside ? KERB_LANE : YARD, z);
    });
    const line = [
        ...lane.filter(({ z }) => z < first - 0.6),
        ...yard,
        ...lane.filter(({ z }) => z > last + 0.6),
    ];
    const curve = evenPace(new CatmullRomCurve3(line, false, 'centripetal'));
    return curve.getSpacedPoints(Math.round(curve.getLength() / STEP));
}

const nearest = (path: readonly Vector3[], [x, z]: Spot): number => {
    const gaps = path.map((at) => Math.hypot(at.x - x, at.z - z));
    return gaps.indexOf(Math.min(...gaps));
};

// How fast a bus drives at each place: slower off the street, in bends and round its stops.
function speedsOf(path: readonly Vector3[], off: readonly Spot[], stops: readonly number[]) {
    const [from, to] = [nearest(path, off[0] ?? [0, 0]), nearest(path, off.at(-1) ?? [0, 0])];
    const speeds = path.map((at, i) => {
        if (stops.includes(i)) return 0;
        const most = i < from || i > to ? CRUISE : YARD_SPEED;
        const [before, after] = [path[i - 4], path[i + 4]];
        if (!before || !after) return most;
        const turn = at.clone().sub(before).angleTo(after.clone().sub(at));
        return Math.min(most, Math.sqrt((SWING * 4 * STEP) / Math.max(turn, 1e-4)));
    });
    const ease = (i: number, from: number) => {
        const eased = Math.sqrt((speeds[from] ?? CRUISE) ** 2 + 2 * PICK_UP * STEP);
        speeds[i] = Math.min(speeds[i] ?? 0, eased);
    };
    for (let i = 1; i < speeds.length; i++) ease(i, i - 1);
    for (let i = speeds.length - 2; i >= 0; i--) ease(i, i + 1);
    return speeds;
}

function lineOf(route: BusRoute, lane: readonly Vector3[]): BusLine {
    const path = pathOf(lane, route.off);
    const stops = route.stops.map((stop) => nearest(path, stop));
    const speeds = speedsOf(path, route.off, stops);
    const steps = speeds.map((speed, i) => (i ? (2 * STEP) / (speed + (speeds[i - 1] ?? 0)) : 0));
    const driving = steps.reduce((sum, step) => sum + step, 0);
    const straight = lane.reduce((sum, at, i) => sum + at.distanceTo(lane[i - 1] ?? at), 0);
    // Waits as long as it takes to join the boulevard again in a gap between the others.
    const wait = (route.late * HEADWAY + straight / CRUISE - driving) / stops.length;
    const [arrives, leaves]: [number[], number[]] = [[], []];
    let clock = 0;
    steps.forEach((step, i) => {
        arrives.push((clock += step));
        leaves.push((clock += stops.includes(i) ? wait : 0));
    });
    const length = (path.length - 1) * STEP;
    const turnsIn = arrives[nearest(path, route.off[0] ?? [0, 0])] ?? 0;
    const buses = Math.ceil(clock / PERIOD);
    return { route, path, length, arrives, leaves, turnsIn, wait, buses };
}

type BusMap = Pick<ResortMap, 'streets' | 'surroundings'>;
// The planting, the crowd and the buses themselves all ask about the same map.
const known = new WeakMap<BusMap, readonly BusLine[]>();

export function busLines(map: BusMap): readonly BusLine[] {
    const found = known.get(map);
    if (found) return found;
    const street = busStreet(map);
    const lane = street ? kerbLane(map, street) : [];
    const lines = street ? BUS_ROUTES.map((route) => lineOf(route, lane)) : [];
    known.set(map, lines);
    return lines;
}

// Every place on the buses' roads, only once where routes share their way.
export function busRoads(map: BusMap): readonly Vector3[] {
    const places = busLines(map).flatMap(({ path }) => path);
    return [...new Map(places.map((at) => [`${at.x.toFixed(1)},${at.z.toFixed(1)}`, at])).values()];
}

// How far along its way a bus is, some seconds after it set out.
export function busAlong({ arrives, leaves }: BusLine, seconds: number): number {
    let [low, high] = [0, arrives.length - 1];
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if ((arrives[middle] ?? 0) <= seconds) low = middle;
        else high = middle - 1;
    }
    const [left, next] = [leaves[low] ?? 0, arrives[low + 1]];
    if (next === undefined || seconds <= left) return low * STEP;
    return (low + (seconds - left) / (next - left)) * STEP;
}

function placeAt({ path }: BusLine, along: number): Vector3 {
    const last = path.length - 1;
    const step = Math.min(Math.max(along / STEP, 0), last);
    const from = Math.min(Math.floor(step), last - 1);
    const [a, b] = [path[from], path[from + 1]];
    if (!a || !b) throw new Error('A bus left its road');
    return a.clone().lerp(b, step - from);
}

// Seconds since a bus last set out from the far end of the boulevard.
function onItsWay({ route, buses }: BusLine, bus: number, seconds: number): number {
    const round = buses * PERIOD;
    const since = seconds + HEAD_START - route.slot * HEADWAY - bus * PERIOD;
    return ((since % round) + round) % round;
}

// Seconds until a bus turns off the boulevard on this round, or below zero once it has.
export const turnsInAfter = (line: BusLine, bus: number, seconds: number): number =>
    line.turnsIn - onItsWay(line, bus, seconds);

export function busPlace(line: BusLine, bus: number, seconds: number): BusPlace {
    const { route, length } = line;
    const along = busAlong(line, onItsWay(line, bus, seconds));
    // Held by its two axles, so that its middle cuts the corners as a long vehicle's does.
    const axle = BUS_SIZE[route.kind].length * 0.3;
    const [front, back] = [placeAt(line, along + axle), placeAt(line, along - axle)];
    return {
        at: front.clone().add(back).multiplyScalar(0.5),
        ahead: front.sub(back).normalize(),
        size: Math.min(Math.max(Math.min(along, length - along) / FADE, 0), 1),
    };
}
