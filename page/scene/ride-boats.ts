import {
    Color,
    Group,
    InstancedMesh,
    Matrix4,
    Quaternion,
    Sphere,
    Vector3,
    type Object3D,
} from 'three';

import type { RideLook } from '../../shared/park-now';
import { RIDES } from '../../shared/rides';
import { WATER, chartCourse, floatBoat, type Course } from './boat-course';
import { ROUTES } from './boat-routes';
import {
    canalHull,
    canalSeats,
    launch,
    launchHull,
    log,
    rapidsRaft,
    storyHull,
    storySeats,
    submarine,
} from './boat-shapes';
import { face } from './facing';
import { beehive } from './pooh-track';
import type { Uniforms } from './materials';
import { isIdle } from './ride-hours';
import { createPieces, type Put } from './pieces';
import { cruiseAt } from './river-show';
import { AXLE, canoe, columbia, markTwain, paddlewheel, raft } from './river-boats';

export interface Fleet {
    readonly name: string;
    // The ride on the map whose boats these are.
    readonly ride: string;
    readonly course: Course;
    readonly boats: number;
    // How far round the first boat is when the others are spread out behind it, in laps.
    readonly phase?: number;
    readonly draw: (put: Put) => void;
    // A part in a different colour on each boat.
    readonly paint?: { readonly draw: (put: Put) => void; readonly colours: readonly string[] };
    // A paddlewheel, which its way through the water turns.
    readonly wheel?: typeof AXLE;
    // How far from its middle a boat's bow and stern rest on the water.
    readonly reach: number;
    // From one boat to the next while they lie at the dock.
    readonly berth: number;
    // Where it lies up instead, and which way it points there.
    readonly harbour?: readonly [x: number, z: number, turn: number];
    // The way it always points, for a boat that goes back and forth.
    readonly facing?: number;
    // How fast it turns round, in radians a second.
    readonly spin?: number;
}

const NAUTICAL = ['#d9667a', '#3f86b8', '#3fa39a', '#e0a13c'] as const;

const RIVER = chartCourse(ROUTES.river);

// Every visit begins with all the boats under way, and none waiting at its dock.
export const UNDER_WAY = 195;
export const FLEETS: readonly Fleet[] = [
    {
        name: 'Mark Twain',
        ride: 'Mark Twain Riverboat',
        course: RIVER,
        boats: 1,
        draw: markTwain,
        wheel: AXLE,
        reach: 1.1,
        berth: 0,
    },
    {
        name: 'Columbia',
        ride: 'Mark Twain Riverboat',
        course: RIVER,
        boats: 1,
        phase: 0.5,
        draw: columbia,
        reach: 1,
        berth: 0,
        harbour: [-25.54, -32.43, -2.228],
    },
    {
        name: 'canoes',
        ride: 'Canoes',
        course: chartCourse(ROUTES.paddling),
        boats: 2,
        // Together with the raft's, this keeps them clear of each other and of both ships
        phase: 1 / 12,
        draw: canoe,
        reach: 0.35,
        berth: 1.13,
    },
    {
        name: 'island raft',
        ride: 'Tom Sawyer Island',
        course: chartCourse(ROUTES.toIsland),
        boats: 1,
        phase: 0.1,
        draw: raft,
        reach: 0.02,
        berth: 0,
        facing: 0.59,
    },
    {
        name: 'launches',
        ride: 'Jungle Cruise',
        course: chartCourse(ROUTES.jungle),
        boats: 6,
        draw: launch,
        paint: { draw: launchHull, colours: ['#8c4034', '#3f6a58', '#a8803c'] },
        reach: 0.27,
        berth: 1.05,
    },
    {
        name: 'story boats',
        ride: 'Storybook Land Canal Boats',
        course: chartCourse(ROUTES.story),
        boats: 7,
        draw: storySeats,
        paint: { draw: storyHull, colours: ['#4f8f86', '#b5574a', '#d2a144'] },
        reach: 0.18,
        berth: 0.7,
    },
    ...[ROUTES.canalNorth, ROUTES.canalSouth].map((route, i) => ({
        name: i ? 'south canal boats' : 'north canal boats',
        ride: "it's a small world",
        course: chartCourse(route),
        boats: 3,
        phase: i / 6,
        draw: canalSeats,
        paint: { draw: canalHull, colours: NAUTICAL },
        reach: 0.13,
        berth: 0.5,
    })),
    {
        name: 'submarines',
        ride: 'Nemo Submarine',
        course: chartCourse(ROUTES.lagoon),
        boats: 6,
        draw: submarine,
        reach: 0.4,
        berth: 1.4,
    },
    {
        name: 'rapids rafts',
        ride: 'Grizzly River Run',
        course: chartCourse(ROUTES.rapids),
        boats: 14,
        draw: rapidsRaft,
        reach: 0.1,
        berth: 0.4,
        spin: 0.35,
    },
    {
        name: 'logs',
        ride: "Tiana's Bayou Adventure",
        course: chartCourse(ROUTES.bayou),
        boats: 3,
        draw: log,
        reach: 0.24,
        berth: 0.7,
    },
    {
        name: 'beehives',
        ride: 'Winnie the Pooh',
        course: chartCourse(ROUTES.hives),
        boats: 5,
        draw: beehive,
        reach: 0.14,
        berth: 0.55,
    },
];

// Where a ride runs through a building, a hill or a cave, and its boats are out of sight.
const HIDDEN: readonly (readonly [x: number, z: number, radius: number])[] = [
    // The clock tower of "it's a small world"
    [10.95, -61.45, 0.95],
    // Finding Nemo's hill
    [19.2, -44.4, 1.45],
    [21, -44.7, 1],
    [22.4, -44.75, 1.3],
    [23.5, -44.47, 0.3],
    // The tunnels of Storybook Land
    [4.02, -51.2, 0.8],
    [-4.22, -52.45, 0.78],
    // Grizzly Peak, with the rock at the top of its lift
    [-9.75, 25.05, 0.8],
    [-8.65, 21.45, 1.6],
    [-7.25, 21.4, 1.35],
    [-9, 22.8, 1.45],
    // Tiana's hill, and the rock that the logs leave by
    [-32.05, -32.75, 0.68],
    [-32.38, -33.76, 0.6],
    [-32, -34.6, 0.45],
    // Winnie the Pooh's hall and both of its barns
    [-38.7, -39.9, 1.6],
    [-36.95, -38.6, 0.55],
    [-40, -38.3, 0.8],
    [-39.75, -37.3, 0.64],
];
export const INDOORS = (x: number, z: number): boolean =>
    HIDDEN.some(([hx, hz, radius]) => Math.hypot(x - hx, z - hz) < radius);

// How deep a boat's own bottom lies under the water's surface.
const DRAUGHT = 0.03;
const UP = new Vector3(0, 1, 0);
const turned = new Quaternion();

export interface Place {
    readonly at: Vector3;
    readonly rotation: Quaternion;
}

// Where one boat of a fleet is, written into `place` so that nothing is made for each frame.
export function boatPlace(fleet: Fleet, boat: number, seconds: number, place: Place): void {
    const { course, boats, phase = 0, reach, facing, spin } = fleet;
    const along = course.alongAt(seconds + (phase + boat / boats) * course.lap);
    float(course, along, reach, place);
    if (facing !== undefined) place.rotation.setFromAxisAngle(UP, facing);
    if (spin) place.rotation.multiply(turned.setFromAxisAngle(UP, spin * seconds + boat * 2.4));
}

const ahead = new Vector3();
function float(course: Course, along: number, reach: number, { at, rotation }: Place): void {
    floatBoat(course, along, reach, at, ahead);
    at.y -= DRAUGHT;
    face(rotation, ahead);
}

export function berthOf(fleet: Fleet, boat: number, place: Place): void {
    const { course, berth, reach, harbour, facing } = fleet;
    float(course, -boat * berth, reach, place);
    if (facing !== undefined) place.rotation.setFromAxisAngle(UP, facing);
    if (!harbour) return;
    const [x, z, turn] = harbour;
    place.at.set(x, WATER - DRAUGHT, z);
    place.rotation.setFromAxisAngle(UP, turn);
}

const river = FLEETS.filter(({ course }) => course === RIVER);
const berth: Place = { at: new Vector3(), rotation: new Quaternion() };

// Where a ship is on its way during Fantasmic!, by the seconds since the show began.
export function sailPlace(ship: string, seconds: number, place: Place): boolean {
    const fleet = river.find(({ name }) => name === ship);
    const cruise = fleet && cruiseAt(ship, seconds, fleet.course.length);
    if (!fleet || !cruise) return false;
    float(fleet.course, cruise.along, fleet.reach, place);
    if (cruise.berthed > 0) {
        berthOf(fleet, 0, berth);
        place.at.lerp(berth.at, cruise.berthed);
        place.rotation.slerp(berth.rotation, cruise.berthed);
    }
    return true;
}

// Where something that drifts down the river lies, some way along from the landing.
export function driftPlace(along: number, place: Place): void {
    float(RIVER, along, 0.2, place);
}

// Everywhere that a fleet goes, so that nothing of it is drawn while all of that is out of view.
function waters({ course }: Fleet): Sphere {
    const count = Math.ceil(course.length);
    const along = Array.from({ length: count }, (_, i) => course.pointAt(i, new Vector3()));
    const sphere = new Sphere().setFromPoints(along);
    sphere.radius += 3;
    return sphere;
}

function meshOf(draw: (put: Put) => void, fleet: Fleet, uniforms: Uniforms) {
    const pieces = createPieces({ windowed: true });
    draw(pieces.group(0, 0));
    const { geometry, material } = pieces.build(uniforms);
    const mesh = new InstancedMesh(geometry, material, fleet.boats);
    mesh.name = fleet.name;
    mesh.boundingSphere = waters(fleet);
    mesh.receiveShadow = true;
    return mesh;
}

function meshesOf(fleet: Fleet, uniforms: Uniforms): readonly InstancedMesh[] {
    const { draw, paint, boats } = fleet;
    const main = meshOf(draw, fleet, uniforms);
    if (!paint) return [main];
    const painted = meshOf(paint.draw, fleet, uniforms);
    for (let i = 0; i < boats; i++) {
        painted.setColorAt(i, new Color(paint.colours[i % paint.colours.length]));
    }
    return [main, painted];
}

const ON_THE_RIVER: ReadonlySet<string> = new Set([
    'Mark Twain',
    'Columbia',
    'canoes',
    'island raft',
]);

export interface RideBoats {
    readonly object: Object3D;
    move(seconds: number): void;
    // Clears the river for Fantasmic!, by the seconds since it began, or opens it again.
    stage(seconds: number | undefined): void;
    show(looks: readonly RideLook[]): void;
    // Keeps the boats of a ride going, whatever else is on, for someone who rides along.
    board(ride: string | undefined): void;
}

export function createRideBoats(uniforms: Uniforms, without: readonly string[] = []): RideBoats {
    const fleets = FLEETS.filter(({ name }) => !without.includes(name)).map((fleet) => {
        const id = RIDES.find(({ name }) => name === fleet.ride)?.id;
        const wheel = fleet.wheel && meshOf(paddlewheel, fleet, uniforms);
        return { fleet, id, meshes: meshesOf(fleet, uniforms), wheel, idle: false };
    });
    const place = { at: new Vector3(), rotation: new Quaternion() };
    const [matrix, whole, turning] = [new Matrix4(), new Vector3(1, 1, 1), new Matrix4()];
    let now = UNDER_WAY;
    let staged: number | undefined;
    let boarded: string | undefined;
    let latest: readonly RideLook[] = [];
    const isStaged = ({ fleet, id }: { readonly fleet: Fleet; readonly id?: string | undefined }) =>
        staged !== undefined && ON_THE_RIVER.has(fleet.name) && (!id || id !== boarded);
    function turn(wheel: InstancedMesh, one: (typeof fleets)[number]): void {
        const { idle } = one;
        const { name, course, phase = 0 } = one.fleet;
        const cruise =
            staged !== undefined && isStaged(one)
                ? cruiseAt(name, staged, course.length)
                : undefined;
        const along = cruise?.along ?? (idle ? 0 : course.alongAt(now + phase * course.lap));
        turning.makeRotationX(along / AXLE.radius).setPosition(0, AXLE.y, AXLE.z);
        wheel.setMatrixAt(0, matrix.multiply(turning));
        wheel.instanceMatrix.needsUpdate = true;
    }
    function set(one: (typeof fleets)[number]): void {
        const { fleet, meshes, wheel, idle } = one;
        const onShow = isStaged(one);
        for (let boat = 0; boat < fleet.boats; boat++) {
            if (onShow && staged !== undefined && sailPlace(fleet.name, staged, place)) {
                // The show has said where it is
            } else if (idle || onShow) berthOf(fleet, boat, place);
            else boatPlace(fleet, boat, now, place);
            matrix.compose(place.at, place.rotation, whole);
            for (const mesh of meshes) mesh.setMatrixAt(boat, matrix);
        }
        for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
        if (wheel) turn(wheel, one);
    }
    fleets.forEach(set);
    function settle(): void {
        for (const one of fleets) {
            const { id } = one;
            const aboard = id !== undefined && id === boarded;
            const idle = !aboard && isIdle(latest.find((look) => look.id === id));
            if (idle === one.idle) continue;
            one.idle = idle;
            set(one);
        }
    }
    const object = new Group().add(
        ...fleets.flatMap(({ meshes, wheel }) => (wheel ? [...meshes, wheel] : meshes)),
    );
    object.name = 'boats';
    return {
        object,
        move(seconds) {
            now = UNDER_WAY + seconds;
            for (const one of fleets) if (!one.idle && !isStaged(one)) set(one);
        },
        stage(seconds) {
            if (seconds === undefined && staged === undefined) return;
            staged = seconds;
            for (const one of fleets) if (ON_THE_RIVER.has(one.fleet.name)) set(one);
        },
        show(looks) {
            latest = looks;
            settle();
        },
        board(ride) {
            boarded = ride;
            settle();
            if (staged === undefined) return;
            for (const one of fleets) if (ON_THE_RIVER.has(one.fleet.name)) set(one);
        },
    };
}
