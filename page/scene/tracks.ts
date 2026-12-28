import {
    BoxGeometry,
    CatmullRomCurve3,
    Color,
    Group,
    InstancedMesh,
    Matrix4,
    Quaternion,
    TubeGeometry,
    Vector3,
    type Object3D,
} from 'three';

import type { Flat, ResortMap } from '../map/types';
import { thunderCurve } from './big-thunder-track';
import { evenPace } from './even-pace';
import {
    GADGET_RED,
    GADGET_TRAIN,
    gadgetCurve,
    isGadgetLoop,
    isGadgetSiding,
} from './gadget-coaster';
import { createHeadlights } from './headlights';
import { instanced, type Instance } from './instances';
import { face } from './facing';
import { litMaterial, type Uniforms } from './materials';
import { points } from './outline';
import { createMonorail } from './monorail';
import {
    isPierCoaster,
    isPierSiding,
    isSkySchool,
    pierCoasterCurve,
    skySchoolCurve,
    upright,
} from './pier-coaster';
import { createPieces } from './pieces';
import { createRailroadBed } from './railroad-bed';
import { curveOf, railroadCurve, type Profile } from './railroad-line';
import { createRailroadTrains } from './railroad-trains';
import { roadCarBoxes } from './road-cars';
import { TRAIN_SPEEDS } from './train-speeds';
import { createTrams } from './trams';
import { trolleyBoxes, type Way } from './trolley-line';

interface Posts {
    readonly gap: number;
    readonly width: number;
    readonly colour?: string;
    // How far from the middle of a lower piece of the same track they have to stand.
    readonly clear?: number;
    // Painted in turn on blocks stacked up each post.
    readonly blocks?: readonly string[];
}
interface Track {
    readonly curve: CatmullRomCurve3;
    readonly closed: boolean;
    readonly radius: number;
    // How many pieces its rail is drawn in, where its points already lie close together.
    readonly steps?: number;
    readonly colour: string;
    readonly posts?: Posts;
    readonly train?: Train;
}
interface Train {
    readonly speed: number;
    // The engine's, then the cars'.
    readonly colours: readonly [string, string];
    readonly cars: number;
    readonly size: number;
    // How far its middle rides above the track.
    readonly lift?: number;
    // Whether it rides over a loop, where its middle is below the track.
    readonly upright?: true;
}

// Big Thunder Mountain's, which has a track of its own.
const MINE_TRAIN: Train = {
    speed: TRAIN_SPEEDS.thunder,
    colours: ['#b3242c', '#d88a2a'],
    cars: 6,
    size: 0.25,
    lift: 0.09,
};

// The map has no track heights, so hills are invented.
function coasterHeight(line: Flat): Profile {
    const corners = points(line);
    const centre = corners.reduce((sum, { y }) => sum + y, 0) / corners.length;
    return (x, z) => 0.45 + 0.75 * (1 + Math.sin(x * 1.1 + centre) * Math.cos(z * 0.9));
}

// The toy bricks that hold up the Gadgetcoaster.
const TOY_BLOCKS = ['#e8b83a', '#3f7fc4', '#d8452e'] as const;
const BLOCK = 0.2;

function gadgetCoaster(line: Flat): Track {
    return {
        curve: gadgetCurve(line),
        closed: true,
        radius: 0.026,
        colour: GADGET_RED,
        posts: { gap: 0.62, width: 0.045, clear: 0.13, blocks: TOY_BLOCKS },
        train: {
            speed: TRAIN_SPEEDS.gadget,
            colours: GADGET_TRAIN,
            cars: 6,
            size: 0.22,
            lift: 0.075,
        },
    };
}

// Their white and pale blue frames are drawn with the pier.
function pierCoaster(line: Flat): Track {
    return {
        curve: pierCoasterCurve(line),
        closed: true,
        radius: 0.045,
        steps: 620,
        colour: '#eceeea',
        train: {
            speed: TRAIN_SPEEDS.incredicoaster,
            colours: ['#c9141e', '#c9141e'],
            cars: 6,
            size: 0.28,
            lift: 0.1,
            upright: true,
        },
    };
}

function skySchool(line: Flat): Track {
    return {
        curve: skySchoolCurve(line),
        closed: true,
        radius: 0.026,
        steps: 220,
        colour: '#c8ccd0',
        train: {
            speed: TRAIN_SPEEDS.sky,
            colours: ['#2a62b0', '#2a62b0'],
            cars: 2,
            size: 0.22,
            lift: 0.08,
        },
    };
}

function coaster(line: Flat, i: number): Track {
    if (isGadgetLoop(line)) return gadgetCoaster(line);

    if (isPierCoaster(line)) return pierCoaster(line);
    if (isSkySchool(line)) return skySchool(line);

    const curve = curveOf(line, coasterHeight(line), false);
    const track = {
        curve,
        closed: false,
        radius: 0.05,
        colour: i === 1 ? '#7d5236' : '#c9b07a',
        posts: { gap: 1.3, width: 0.035 },
    };
    if (curve.getLength() <= 18) return track;
    const colours = ['#e8b23a', '#e8b23a'] as const;
    return { ...track, train: { speed: 1.5, colours, cars: 5, size: 0.32 } };
}

function layTracks({ coasters }: ResortMap): readonly Track[] {
    return coasters
        .map((line, i) => ({ line, i }))
        .filter(({ line }) => line.length >= 8 && !isGadgetSiding(line) && !isPierSiding(line))
        .map(({ line, i }) => coaster(line, i));
}

// Where posts stand and how tall they are, moved a little along the track if a train passes below.
function postSpots({ curve, posts }: Track): Vector3[] {
    if (!posts) return [];
    const { gap, clear } = posts;
    const length = curve.getLength();
    const count = Math.floor(length / gap);
    if (clear === undefined) {
        return Array.from({ length: count }, (_, i) => curve.getPointAt(i / count));
    }
    const lower = curve.getSpacedPoints(Math.ceil(length / 0.04));
    const free = ({ x, y, z }: Vector3) =>
        !lower.some((at) => at.y < y - 0.1 && Math.hypot(at.x - x, at.z - z) < clear);
    return Array.from({ length: count }, (_, i) => i / count).flatMap((share) => {
        const near = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((step) =>
            curve.getPointAt((share + step / length + 1) % 1),
        );
        return near.find(free) ?? [];
    });
}

const supportSpots = (track: Track) => postSpots(track).filter(({ y }) => y > 0.3);

export const coasterPosts = (map: ResortMap): (readonly [x: number, z: number, top: number])[] =>
    layTracks(map)
        .flatMap(supportSpots)
        .map(({ x, y, z }) => [x, z, y]);

function supports(track: Track): Instance[] {
    const { posts } = track;
    if (!posts) return [];
    const { width, blocks } = posts;
    return supportSpots(track).flatMap(({ x, y, z }, post) => {
        const count = blocks ? Math.max(1, Math.round(y / BLOCK)) : 1;
        return Array.from({ length: count }, (_, i) => ({
            at: [x, (y * i) / count, z] as const,
            size: [width, y / count, width] as const,
            colour: new Color(blocks?.[(i + post) % blocks.length] ?? posts.colour ?? '#e3e0d6'),
        }));
    });
}

interface Car {
    readonly curve: Way;
    readonly speed: number;
    readonly offset: number;
    readonly size: Vector3;
    readonly colour: Color;
    readonly lift: number;
    readonly loops: boolean;
    // To the right, up and ahead of the curve, for a box that stays level from side to side.
    readonly seat?: Vector3;
    // How far such a box leans back from level.
    readonly lean?: Quaternion;
}

function carsOf({ curve: line, train }: Pick<Track, 'curve' | 'train'>): Car[] {
    if (!train) return [];
    const curve = evenPace(line);
    const { speed, colours, cars, size, lift = 0.2, upright: loops = false } = train;
    const length = curve.getLength();
    return Array.from({ length: cars }, (_, i) => ({
        curve,
        speed: speed / length,
        offset: (i * size * 1.2) / length,
        size: new Vector3(size * 0.5, size * 0.52, size * 1.02),
        colour: new Color(colours[i ? 1 : 0]),
        lift,
        loops,
    }));
}

const roadCars = (): Car[] =>
    roadCarBoxes().map(({ road, speed, offset, seat, size, colour }) => ({
        curve: road.curve,
        speed,
        offset,
        size: new Vector3(...size),
        colour: new Color(colour),
        lift: 0,
        loops: false,
        seat: new Vector3(...seat),
    }));

const RIGHT = new Vector3(1, 0, 0);
const trolleyCars = (): Car[] =>
    trolleyBoxes().map(({ way, seat, size, colour, lean }) => ({
        curve: way,
        speed: 0,
        offset: 0,
        size: new Vector3(...size),
        colour: new Color(colour),
        lift: 0,
        loops: false,
        seat: new Vector3(...seat),
        ...(lean && { lean: new Quaternion().setFromAxisAngle(RIGHT, lean) }),
    }));

const UP = new Vector3(0, 1, 0);
const place = new Vector3();

function createTrains(cars: readonly Car[], uniforms: Uniforms) {
    const material = litMaterial(uniforms, { surface: 'plain' });
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, cars.length);
    cars.forEach(({ colour }, i) => mesh.setColorAt(i, colour));
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    const [at, ahead] = [new Vector3(), new Vector3()];
    const [rotation, matrix] = [new Quaternion(), new Matrix4()];
    const move = (seconds: number) => {
        cars.forEach(({ curve, speed, offset, size, lift, loops, seat, lean }, i) => {
            const along = (((seconds * speed - offset) % 1) + 1) % 1;
            curve.getPointAt(along, at);
            curve.getTangentAt(along, ahead);
            const up = loops ? upright(at, ahead) : UP;
            at.addScaledVector(up, lift);
            face(rotation, ahead, up);
            if (seat) at.add(place.set(-seat.x, seat.y, seat.z).applyQuaternion(rotation));
            if (lean) rotation.multiply(lean);
            mesh.setMatrixAt(i, matrix.compose(at, rotation, size));
        });
        mesh.instanceMatrix.needsUpdate = true;
    };
    move(0);
    return { mesh, move };
}

export interface Tracks {
    readonly object: Object3D;
    move(seconds: number): void;
}

export function createTracks(map: ResortMap, uniforms: Uniforms): Tracks {
    const tracks = layTracks(map);
    const rails = createPieces();
    const put = rails.group(0, 0);
    for (const { curve, closed, radius, colour, steps: wanted } of tracks) {
        const steps = wanted ?? Math.min(1200, curve.points.length * 6);
        put(new TubeGeometry(curve, steps, radius, 5, closed), colour, [0, 0, 0]);
    }
    const posts = instanced(
        new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        litMaterial(uniforms, { surface: 'plain' }),
        tracks.flatMap(supports),
    );
    const mine = { curve: thunderCurve(), train: MINE_TRAIN };
    const trains = createTrains(
        [...[...tracks, mine].flatMap(carsOf), ...trolleyCars(), ...roadCars()],
        uniforms,
    );
    const headlights = createHeadlights(uniforms);
    const monorail = createMonorail(map, uniforms);
    const line = railroadCurve(map.railroad);
    const railroad = createRailroadTrains(line, uniforms);
    const trams = createTrams(map, uniforms);
    for (const each of [trains.mesh, monorail.object, railroad.object, headlights.object])
        each.name = 'trains';
    trams.object.name = 'trams';
    return {
        object: new Group().add(
            rails.build(uniforms),
            posts,
            trains.mesh,
            headlights.object,
            monorail.object,
            createRailroadBed(line, uniforms),
            railroad.object,
            trams.object,
        ),
        move(seconds) {
            trains.move(seconds);
            headlights.move(seconds);
            monorail.move(seconds);
            railroad.move(seconds);
            trams.move(seconds);
        },
    };
}
