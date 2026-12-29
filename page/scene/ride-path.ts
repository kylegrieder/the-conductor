import { Vector3, type CatmullRomCurve3 } from 'three';

import type { ResortMap } from '../map/types';
import type { RideAlongKey } from '../ride-alongs';
import { thunderCurve, thunderHides } from './big-thunder-track';
import { evenPace } from './even-pace';
import { gadgetCurve, isGadgetLoop } from './gadget-coaster';
import { SPEED as MONORAIL_SPEED } from './monorail';
import { monorailCurve } from './monorail-line';
import { contains, points } from './outline';
import { pierCoasters, upright } from './pier-coaster';
import { RACE, RACE_SPEED, RACE_TUNNELS, ROAD_CARS } from './racers-road';
import { railroadCurve } from './railroad-line';
import { FIRST_CAR, railroadStops, timetable } from './railroad-timetable';
import { inTunnel } from './railroad-tunnel';
import { skyAlong, skyCircuit } from './sky-school-cars';
import { MOUND } from './toontown-railway';
import { TRAIN_SPEEDS } from './train-speeds';

const UP = new Vector3(0, 1, 0);
const GAP = 0.05;
// How many seconds of the track around it settle which way a guest looks.
const LOOK_AROUND_S = 0.3;
const LEAST_LOOK = 0.3;
// The track is mapped as points, and this takes the kink out of each.
const EASED = 0.12;
const DUSK = 0.25;

export interface Pose {
    readonly eye: Vector3;
    readonly ahead: Vector3;
    readonly up: Vector3;
    // From 0 in the open to 1 inside a tunnel, where there is nothing to see.
    dark: number;
}
export const freshPose = (): Pose => ({
    eye: new Vector3(),
    ahead: new Vector3(0, 0, -1),
    up: UP.clone(),
    dark: 0,
});

export interface RidePath {
    // Which way guests face to begin with, turned to the left of the way they travel.
    readonly turn: number;
    poseAt(seconds: number, pose: Pose): Pose;
}

interface Seat {
    readonly curve: CatmullRomCurve3;
    readonly speed: number;
    // The eyes of a guest, above the track and to the right of it.
    readonly high: number;
    readonly aside?: number;
    readonly turn?: number;
    distanceAt(seconds: number, length: number): number;
    upAt?(at: Vector3, ahead: Vector3): Vector3;
    isDark?(at: Vector3, share: number, along: number): boolean;
}

// Each value becomes the average of those around it, the nearest ones counting most.
function softened(values: readonly number[], reach: number, closed: boolean): number[] {
    const spread = reach / GAP;
    const wide = Math.ceil(spread * 2.5);
    const weights = Array.from({ length: 2 * wide + 1 }, (_, i) =>
        Math.exp(-(((i - wide) / spread) ** 2) / 2),
    );
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const count = values.length;
    const near = (i: number) =>
        closed ? (i + count * wide) % count : Math.min(count - 1, Math.max(0, i));
    return values.map(
        (_, i) =>
            weights.reduce(
                (sum, weight, j) => sum + weight * (values[near(i + j - wide)] ?? 0),
                0,
            ) / total,
    );
}

function softenedLine(line: readonly Vector3[], reach: number, closed: boolean): Vector3[] {
    const [x, y, z] = (['x', 'y', 'z'] as const).map((axis) =>
        softened(
            line.map((at) => at[axis]),
            reach,
            closed,
        ),
    );
    return line.map((_, i) => new Vector3(x?.[i], y?.[i], z?.[i]));
}

// What a guest would see at even steps along the track, before any of it is smoothed.
function stopsOf(
    { high, aside = 0, upAt = () => UP, isDark }: Seat,
    curve: CatmullRomCurve3,
    length: number,
    count: number,
) {
    return Array.from({ length: curve.closed ? count : count + 1 }, (_, i) => {
        const share = i / count;
        const [at, ahead] = [curve.getPointAt(share), curve.getTangentAt(share)];
        const up = upAt(at, ahead).clone();
        const right = new Vector3().crossVectors(ahead, up).normalize();
        const dark = isDark?.(at, share, share * length) ? 1 : 0;
        const eye = at.clone().addScaledVector(up, high).addScaledVector(right, aside);
        return { eye, ahead, up, dark };
    });
}

function pathOf(seat: Seat): RidePath {
    const { speed, turn = 0, distanceAt } = seat;
    const curve = evenPace(seat.curve);
    const [length, { closed }] = [curve.getLength(), curve];
    const count = Math.ceil(length / GAP);
    const stops = stopsOf(seat, curve, length, count);
    const reach = Math.max(LEAST_LOOK, speed * LOOK_AROUND_S);
    const eyes = softenedLine(
        stops.map(({ eye }) => eye),
        EASED,
        closed,
    );
    const aheads = softenedLine(
        stops.map(({ ahead }) => ahead),
        reach,
        closed,
    );
    const ups = softenedLine(
        stops.map(({ up }) => up),
        reach,
        closed,
    );
    const darks = softened(
        stops.map(({ dark }) => dark),
        DUSK,
        closed,
    );
    const blend = (out: Vector3, line: readonly Vector3[], from: number, to: number, by: number) =>
        out.lerpVectors(line[from] ?? UP, line[to] ?? UP, by);
    return {
        turn,
        poseAt(seconds, pose) {
            const along = (((distanceAt(seconds, length) / length) % 1) + 1) % 1;
            const from = Math.min(Math.floor(along * count), stops.length - 1);
            const to = closed ? (from + 1) % stops.length : Math.min(from + 1, stops.length - 1);
            const by = along * count - from;
            blend(pose.eye, eyes, from, to, by);
            blend(pose.ahead, aheads, from, to, by).normalize();
            blend(pose.up, ups, from, to, by);
            pose.up.addScaledVector(pose.ahead, -pose.up.dot(pose.ahead)).normalize();
            const dark = (darks[from] ?? 0) * (1 - by) + (darks[to] ?? 0) * by;
            // Full well before the rock closes in, and until after it has opened again.
            pose.dark = Math.min(1, dark * 2);
            return pose;
        },
    };
}

const atSpeed = (speed: number, front = 0) => ({
    speed,
    distanceAt: (seconds: number) => seconds * speed + front,
});

function racer(): Seat {
    const { out, home } = RACE_TUNNELS;
    return {
        ...atSpeed(RACE_SPEED, -0.03),
        curve: RACE.curve,
        high: 0.155,
        aside: ROAD_CARS[0]?.aside ?? 0,
        isDark: (_, __, along) => along < out[1] || along > home[0],
    };
}

// Where the railroad goes through the walls of buildings between Tomorrowland and Main Street.
const WALLS = [
    [27.88, -30.61, 0.35],
    [26.73, -28.19, 0.4],
    [21.6, -18.85, 1.5],
    [9.4, -9.52, 0.45],
] as const;
// Under the planted hill beside Mickey's Toontown, whose mouths stand a little way out.
const underHill = (x: number, z: number) => z < -58 && x > MOUND.west - 0.2 && x < MOUND.east + 0.2;
// The low show buildings behind Adventureland and New Orleans Square, which hide the whole train.
function indoorsOn({ buildings }: ResortMap): (x: number, z: number) => boolean {
    const low = buildings
        .map(({ outline }) => points(outline))
        .filter((corners) => corners.some(({ x, y }) => x < -18 && x > -25 && y > -20 && y < -12));
    return (x, z) =>
        WALLS.some(([wx, wz, reach]) => Math.hypot(x - wx, z - wz) < reach) ||
        (x < -18 && z > -20 && low.some((corners) => contains(corners, x, z)));
}

function railroad(map: ResortMap): Seat {
    const curve = railroadCurve(map.railroad);
    const indoors = indoorsOn(map);
    const frontOf = timetable(railroadStops(curve), evenPace(curve).getLength());
    return {
        curve,
        speed: 1,
        // On the left, to look over the other guests at the park, which is on the right all the way.
        high: 0.322,
        aside: -0.045,
        turn: -0.9,
        distanceAt: (seconds) => frontOf(0, seconds) - FIRST_CAR,
        isDark: ({ x, z }) => inTunnel(x, z) || underHill(x, z) || indoors(x, z),
    };
}

const SEATS: Readonly<Record<RideAlongKey, (map: ResortMap) => Seat>> = {
    incredicoaster: (map) => ({
        ...atSpeed(TRAIN_SPEEDS.incredicoaster, 0.07),
        curve: pierCoasters(map).pier,
        high: 0.21,
        upAt: upright,
        // Under the boardwalk, on the way to the launch
        isDark: ({ x, y, z }) => x > -14.85 && x < -12.8 && z > 46 && z < 47 && y < 0.4,
    }),
    racers: racer,
    thunder: () => ({
        // Just ahead of the engine, whose cab hides the view from the cars behind it
        ...atSpeed(TRAIN_SPEEDS.thunder, 0.2),
        curve: thunderCurve(),
        high: 0.16,
        isDark: (_, share) => thunderHides(share),
    }),
    sky(map) {
        const circuit = skyCircuit(map);
        return {
            curve: pierCoasters(map).sky,
            speed: 1,
            high: 0.185,
            distanceAt: (seconds) => skyAlong(circuit, seconds) + 0.05,
        };
    },
    gadget({ coasters }) {
        const line = coasters.find(isGadgetLoop);
        if (!line) throw new Error('Gadgetcoaster is not on the map');
        return { ...atSpeed(TRAIN_SPEEDS.gadget, 0.05), curve: gadgetCurve(line), high: 0.17 };
    },
    // At the front window, just ahead of the nose, which would otherwise be all there is to see
    monorail: (map) => ({
        ...atSpeed(MONORAIL_SPEED, 0.68),
        curve: monorailCurve(map),
        high: 0.225,
    }),
    railroad,
};

// Where a guest on each ride sits and looks, aboard the very train that is drawn in the park.
export const ridePath = (key: RideAlongKey, map: ResortMap): RidePath => pathOf(SEATS[key](map));
