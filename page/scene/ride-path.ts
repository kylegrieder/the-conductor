import { Vector3, type CatmullRomCurve3 } from 'three';

import type { ResortMap } from '../map/types';
import type { RideAlongKey } from '../ride-alongs';
import { BOAT_SEATS } from './boat-seats';
import { carriedPath } from './carried-seats';
import { thunderCurve, thunderHides } from './big-thunder-track';
import { evenPace } from './even-pace';
import { GENTLE_SEATS } from './road-seats';
import { gadgetCurve, isGadgetLoop } from './gadget-coaster';
import { SPEED as MONORAIL_SPEED } from './monorail';
import { TUBES, tubeSpan } from './incredicoaster';
import { monorailCurve } from './monorail-line';
import { contains, points } from './outline';
import { pierCoasters, upright } from './pier-coaster';
import { HOME, lapAt, TOWN, type Leg } from './racers-lap';
import {
    RACE,
    RACE_SPEED,
    RACE_TUNNELS,
    ROAD_CARS,
    SCENIC,
    SCENIC_SPEED,
    SCENIC_TUNNELS,
} from './racers-road';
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
// How long the blink lasts where one part of a ride gives way to another.
const CHANGE_S = 0.5;

export interface Pose {
    readonly eye: Vector3;
    readonly ahead: Vector3;
    readonly up: Vector3;
    // From 0 where a guest can see to 1 in the blink at the mouth of a tunnel.
    dark: number;
    // Which of the ride's rooms the guest is in, or none in the open.
    room?: number | undefined;
}
export const freshPose = (): Pose => ({
    eye: new Vector3(),
    ahead: new Vector3(0, 0, -1),
    up: UP.clone(),
    dark: 0,
    room: undefined,
});

// A stretch of a ride that goes indoors, measured along its curve, which may start before its first point.
export interface Room {
    readonly name: RoomName;
    readonly curve: CatmullRomCurve3;
    readonly length: number;
    readonly from: number;
    readonly to: number;
}

export interface RidePath {
    readonly rooms: readonly Room[];
    // Which way guests face to begin with, turned to the left of the way they travel.
    readonly turn: number;
    poseAt(seconds: number, pose: Pose): Pose;
}

export type RoomName =
    | 'boardwalk'
    | 'dash'
    | 'stretch'
    | 'flames'
    | 'bats'
    | 'pools'
    | 'mine'
    | 'blast'
    | 'hollow'
    | 'canyon'
    | 'primeval'
    | 'bayou'
    | 'passage'
    | 'cave'
    | 'town'
    | 'launch'
    | 'caverns'
    | 'frost'
    | 'ice'
    | 'glacier'
    | 'grotto'
    | 'whale';

export interface Seat {
    readonly curve: CatmullRomCurve3;
    readonly speed: number;
    // The eyes of a guest, above the track and to the right of it.
    readonly high: number;
    readonly aside?: number;
    readonly turn?: number;
    // Whether the ride changes from this curve to another at both its ends.
    readonly part?: true;
    distanceAt(seconds: number, length: number): number;
    upAt?(at: Vector3, ahead: Vector3): Vector3;
    roomAt?(at: Vector3, share: number, along: number): RoomName | undefined;
    // How far the vehicle has turned round on the spot.
    spinAt?(seconds: number): number;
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
    { high, aside = 0, upAt = () => UP, roomAt }: Seat,
    curve: CatmullRomCurve3,
    length: number,
    count: number,
) {
    return Array.from({ length: curve.closed ? count : count + 1 }, (_, i) => {
        const share = i / count;
        const [at, ahead] = [curve.getPointAt(share), curve.getTangentAt(share)];
        const up = upAt(at, ahead).clone();
        const right = new Vector3().crossVectors(ahead, up).normalize();
        const room = roomAt?.(at, share, share * length);
        const eye = at.clone().addScaledVector(up, high).addScaledVector(right, aside);
        return { eye, ahead, up, room };
    });
}

// Each run of stops in the same room, the last of which may carry on past the start of a closed curve.
function roomsOf(
    names: readonly (RoomName | undefined)[],
    curve: CatmullRomCurve3,
    length: number,
    count: number,
): { rooms: readonly Room[]; roomOf: readonly (number | undefined)[] } {
    const runs: { name: RoomName; from: number; to: number }[] = [];
    names.forEach((name, i) => {
        const last = runs.at(-1);
        if (!name) return;
        if (last && last.name === name && last.to === i - 1) last.to = i;
        else runs.push({ name, from: i, to: i });
    });
    const [first, last] = [runs[0], runs.at(-1)];
    const wraps = curve.closed && first && last && first !== last && first.name === last.name;
    if (wraps && first.from === 0 && last.to === names.length - 1) {
        first.from = last.from - names.length;
        runs.pop();
    }
    const roomOf = names.map((_, i) => {
        const at = runs.findIndex(
            ({ from, to }) => (i >= from && i <= to) || i - names.length >= from,
        );
        return at < 0 ? undefined : at;
    });
    const toLength = (stop: number) => (stop / count) * length;
    const rooms = runs.map(({ name, from, to }) => ({
        name,
        curve,
        length,
        from: toLength(from),
        to: toLength(to),
    }));
    return { rooms, roomOf };
}

interface Way {
    readonly rooms: readonly Room[];
    readonly length: number;
    poseOn(distance: number, pose: Pose): Pose;
}

function wayOf(seat: Seat): Way {
    const { speed, part = false } = seat;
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
    const { rooms, roomOf } = roomsOf(
        stops.map(({ room }) => room),
        curve,
        length,
        count,
    );
    const insides = softened(
        stops.map(({ room }) => (room ? 1 : 0)),
        DUSK,
        closed,
    );
    const blend = (out: Vector3, line: readonly Vector3[], from: number, to: number, by: number) =>
        out.lerpVectors(line[from] ?? UP, line[to] ?? UP, by);
    return {
        rooms,
        length,
        poseOn(distance, pose) {
            const turns = distance / length;
            const along = part ? Math.min(1, Math.max(0, turns)) : ((turns % 1) + 1) % 1;
            const from = Math.min(Math.floor(along * count), stops.length - 1);
            const to = closed ? (from + 1) % stops.length : Math.min(from + 1, stops.length - 1);
            const by = along * count - from;
            blend(pose.eye, eyes, from, to, by);
            blend(pose.ahead, aheads, from, to, by).normalize();
            blend(pose.up, ups, from, to, by);
            pose.up.addScaledVector(pose.ahead, -pose.up.dot(pose.ahead)).normalize();
            const inside = (insides[from] ?? 0) * (1 - by) + (insides[to] ?? 0) * by;
            // Darkest on the threshold, and for a moment to both sides of it.
            const mouth = 1.3 * (1 - Math.abs(2 * inside - 1));
            const end = part ? Math.min(along, 1 - along) * length : Infinity;
            const change = 1.3 - end / (speed * CHANGE_S);
            pose.dark = Math.min(1, Math.max(0, mouth < 0.02 ? 0 : mouth, change));
            pose.room = roomOf[by < 0.5 ? from : to];
            return pose;
        },
    };
}

function pathOf(seat: Seat): RidePath {
    const { rooms, length, poseOn } = wayOf(seat);
    return {
        rooms,
        turn: seat.turn ?? 0,
        poseAt(seconds, pose) {
            poseOn(seat.distanceAt(seconds, length), pose);
            if (seat.spinAt) pose.ahead.applyAxisAngle(pose.up, seat.spinAt(seconds));
            return pose;
        },
    };
}

export const atSpeed = (speed: number, front = 0) => ({
    speed,
    distanceAt: (seconds: number) => seconds * speed + front,
});

const within = ([from, to]: readonly [number, number], along: number) =>
    along >= from && along <= to;

const CAR_SEAT = { high: 0.155, part: true } as const;

// The whole ride, aboard a car on each road in turn and through the rooms between them.
function racersPath(): RidePath {
    const { out, home } = RACE_TUNNELS;
    const { cave, block, exit } = SCENIC_TUNNELS;
    const legs: readonly (readonly [Leg, Seat])[] = [
        [
            'scenic',
            {
                ...atSpeed(SCENIC_SPEED),
                ...CAR_SEAT,
                curve: SCENIC.curve,
                roomAt: (_, __, along) =>
                    [cave, block, exit].some((span) => within(span, along)) ? 'cave' : undefined,
            },
        ],
        ['town', { ...atSpeed(SCENIC_SPEED), ...CAR_SEAT, curve: TOWN, roomAt: () => 'town' }],
        [
            'race',
            {
                ...atSpeed(RACE_SPEED),
                ...CAR_SEAT,
                curve: RACE.curve,
                aside: ROAD_CARS[0]?.aside ?? 0,
                roomAt: (_, __, along) =>
                    within(out, along) ? 'launch' : within(home, along) ? 'launch' : undefined,
            },
        ],
        ['home', { ...atSpeed(SCENIC_SPEED), ...CAR_SEAT, curve: HOME, roomAt: () => 'caverns' }],
    ];
    const ways = new Map(legs.map(([leg, seat]) => [leg, wayOf(seat)] as const));
    const rooms = [...ways.values()].flatMap((way) => way.rooms);
    return {
        rooms,
        turn: 0,
        poseAt(seconds, pose) {
            const { leg, share } = lapAt(seconds);
            const way = ways.get(leg);
            if (!way) return pose;
            way.poseOn(share * way.length, pose);
            const room = pose.room === undefined ? undefined : way.rooms[pose.room];
            pose.room = room && rooms.indexOf(room);
            return pose;
        },
    };
}

// The buildings between Tomorrowland and Main Street that hold the two dioramas.
function dioramaAt(x: number, z: number): RoomName | undefined {
    if (x > 22.2 && x < 27.95 && z > -30.7 && z < -19.9) return 'canyon';
    return x > 9.35 && x < 20.95 && z > -17.85 && z < -9.5 ? 'primeval' : undefined;
}
// Under the planted hill beside Mickey's Toontown, whose mouths stand a little way out.
const underHill = (x: number, z: number) => z < -58 && x > MOUND.west - 0.2 && x < MOUND.east + 0.2;
// The low show buildings behind Adventureland and New Orleans Square, which hide the whole train.
function indoorsOn({ buildings }: ResortMap): (x: number, z: number) => boolean {
    const low = buildings
        .map(({ outline }) => points(outline))
        .filter((corners) => corners.some(({ x, y }) => x < -18 && x > -25 && y > -20 && y < -12));
    return (x, z) => x < -18 && z > -20 && low.some((corners) => contains(corners, x, z));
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
        roomAt({ x, z }) {
            if (inTunnel(x, z)) return 'bayou';
            return underHill(x, z) || indoors(x, z) ? 'passage' : dioramaAt(x, z);
        },
    };
}

// Each tunnel of Big Thunder Mountain, told apart by where it is.
function thunderRoom(x: number, y: number, z: number): RoomName {
    if (x < -12.95 && z > -42.35) return 'bats';
    if (x < -14 && z < -44.5 && z > -46) return 'hollow';
    if (x > -9.5) return 'mine';
    return z < -46.6 || (x < -12.05 && y < 0.63) ? 'blast' : 'pools';
}

const SEATS: Readonly<Partial<Record<RideAlongKey, (map: ResortMap) => Seat>>> = {
    ...GENTLE_SEATS,
    ...BOAT_SEATS,
    incredicoaster(map) {
        const curve = pierCoasters(map).pier;
        const [climb, bend, hill] = TUBES.map((tube) => tubeSpan(evenPace(curve), tube));
        return {
            ...atSpeed(TRAIN_SPEEDS.incredicoaster, 0.07),
            curve,
            high: 0.21,
            upAt: upright,
            roomAt({ x, y, z }, _, along) {
                if (climb && within(climb, along)) return 'dash';
                if (hill && within(hill, along)) return 'stretch';
                if (bend && within(bend, along)) return 'flames';
                const under = x > -14.85 && x < -12.8 && z > 46 && z < 47 && y < 0.4;
                return under ? 'boardwalk' : undefined;
            },
        };
    },
    thunder: () => ({
        // Just ahead of the engine, whose cab hides the view from the cars behind it
        ...atSpeed(TRAIN_SPEEDS.thunder, 0.2),
        curve: thunderCurve(),
        high: 0.16,
        roomAt: ({ x, y, z }, share) => (thunderHides(share) ? thunderRoom(x, y, z) : undefined),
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
export function ridePath(key: RideAlongKey, map: ResortMap): RidePath {
    if (key === 'racers') return racersPath();
    const seat = SEATS[key];
    return seat ? pathOf(seat(map)) : carriedPath(key);
}
