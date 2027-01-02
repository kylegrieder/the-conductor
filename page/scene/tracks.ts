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
} from 'three';

import { RIDE_ALONGS, type RideAlongKey } from '../ride-alongs';
import type { Flat, ResortMap } from '../map/types';
import { evenPace } from './even-pace';
import {
    GADGET_RED,
    GADGET_TRAIN,
    gadgetCurve,
    isGadgetLoop,
    STATION as GADGET_STATION,
} from './gadget-coaster';
import { STATION as PIER_STATION } from './coaster-station';
import { createHeadlights } from './headlights';
import { instanced, type Instance } from './instances';
import { face } from './facing';
import { litMaterial, type Uniforms } from './materials';
import { createMineTrains } from './mine-trains';
import { createMonorail } from './monorail';
import { isPierCoaster, pierCoasterCurve, pierCoasters, upright } from './pier-coaster';
import { createPieces } from './pieces';
import { createRailroadBed } from './railroad-bed';
import { railroadCurve } from './railroad-line';
import { createRailroadTrains } from './railroad-trains';
import { keepHours, shareNear, together, type RideHours } from './ride-hours';
import { roadCarBoxes } from './road-cars';
import { skySchoolWhirl } from './sky-school-cars';
import { addSkySchoolTrack } from './sky-school-track';
import { TRAIN_SPEEDS } from './train-speeds';
import { createTrams } from './trams';
import { trolleyBoxes, type Way } from './trolley-line';
import { createWhirls, type Whirls } from './whirl';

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
    readonly ride: string;
    readonly station: { readonly x: number; readonly z: number };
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
            ride: 'Gadgetcoaster',
            station: GADGET_STATION,
            speed: TRAIN_SPEEDS.gadget,
            colours: GADGET_TRAIN,
            cars: 6,
            size: 0.22,
            lift: 0.075,
        },
    };
}

interface PierColours {
    readonly track: string;
    // The rails of the little coaster beside it.
    readonly sky?: string;
    readonly trains: readonly [string, string];
}
const INCREDICOASTER: PierColours = { track: '#eceeea', trains: ['#c9141e', '#c9141e'] };

// Their white and pale blue frames are drawn with the pier.
function pierCoaster(line: Flat, { track, trains }: PierColours): Track {
    return {
        curve: pierCoasterCurve(line),
        closed: true,
        radius: 0.045,
        steps: 620,
        colour: track,
        train: {
            ride: 'Incredicoaster',
            station: PIER_STATION,
            speed: TRAIN_SPEEDS.incredicoaster,
            colours: trains,
            cars: 6,
            size: 0.28,
            lift: 0.1,
            upright: true,
        },
    };
}

// Each is drawn by hand, because the map has no track heights.
function coaster(line: Flat, pier: PierColours): Track | undefined {
    if (isGadgetLoop(line)) return gadgetCoaster(line);
    return isPierCoaster(line) ? pierCoaster(line, pier) : undefined;
}

const layTracks = ({ coasters }: ResortMap, pier = INCREDICOASTER): readonly Track[] =>
    coasters.flatMap((line) => coaster(line, pier) ?? []);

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
    // Whose hours it keeps, if it belongs to a ride.
    readonly ride?: string;
    // Where along the curve it waits while the ride is closed, or nowhere if it is put away.
    readonly rest?: number;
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
    const { ride, station, speed, colours, cars, size } = train;
    const { lift = 0.2, upright: loops = false } = train;
    const length = curve.getLength();
    const middle = shareNear(curve, [station.x, station.z]);
    return Array.from({ length: cars }, (_, i) => ({
        ride,
        rest: middle + (((cars - 1) / 2 - i) * size * 1.2) / length,
        curve,
        speed: speed / length,
        offset: (i * size * 1.2) / length,
        size: new Vector3(size * 0.5, size * 0.52, size * 1.02),
        colour: new Color(colours[i ? 1 : 0]),
        lift,
        loops,
    }));
}

const roadCars = (hasRacers: boolean): Car[] =>
    roadCarBoxes(hasRacers).map(({ road, ride, rest, speed, offset, seat, size, colour }) => ({
        ride,
        ...(rest !== undefined && { rest }),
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
    const stand = (
        { curve, size, lift, loops, seat, lean }: Car,
        i: number,
        share: number | undefined,
    ) => {
        if (share === undefined) mesh.setMatrixAt(i, matrix.makeScale(0, 0, 0));
        else {
            const along = ((share % 1) + 1) % 1;
            curve.getPointAt(along, at);
            curve.getTangentAt(along, ahead);
            const up = loops ? upright(at, ahead) : UP;
            at.addScaledVector(up, lift);
            face(rotation, ahead, up);
            if (seat) at.add(place.set(-seat.x, seat.y, seat.z).applyQuaternion(rotation));
            if (lean) rotation.multiply(lean);
            mesh.setMatrixAt(i, matrix.compose(at, rotation, size));
        }
        mesh.instanceMatrix.needsUpdate = true;
    };
    const poseOf = (ride: string | undefined) => {
        const own = cars.flatMap((car, i) => (car.ride === ride ? [[car, i] as const] : []));
        return (seconds: number, resting = false) => {
            for (const [car, i] of own)
                stand(car, i, resting ? car.rest : seconds * car.speed - car.offset);
        };
    };
    const rides = new Set(cars.flatMap(({ ride }) => ride ?? []));
    const hours = [...rides].map((ride) => keepHours(ride, poseOf(ride)));
    const free = poseOf(undefined);
    const move = (seconds: number) => {
        free(seconds);
        for (const each of hours) each.move(seconds);
    };
    move(0);
    return { mesh, free, hours };
}

export interface Tracks extends Omit<Whirls, 'board' | 'rest'> {
    board(key: RideAlongKey | undefined): void;
}

interface Lines {
    readonly railroad: CatmullRomCurve3;
    // Whether the trolleys and the racers of today run.
    readonly streets: boolean;
    readonly pier?: PierColours;
}

export function createTracks(
    map: ResortMap,
    uniforms: Uniforms,
    { railroad: line, streets, pier }: Lines = {
        railroad: railroadCurve(map.railroad),
        streets: true,
    },
): Tracks {
    const tracks = layTracks(map, pier);
    const rails = createPieces();
    const put = rails.group(0, 0);
    for (const { curve, closed, radius, colour, steps: wanted } of tracks) {
        const steps = wanted ?? Math.min(1200, curve.points.length * 6);
        put(new TubeGeometry(curve, steps, radius, 5, closed), colour, [0, 0, 0]);
    }
    addSkySchoolTrack(put, pierCoasters(map).sky, pier?.sky);
    const posts = instanced(
        new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        litMaterial(uniforms, { surface: 'plain' }),
        tracks.flatMap(supports),
    );
    const trains = createTrains(
        [...tracks.flatMap(carsOf), ...(streets ? trolleyCars() : []), ...roadCars(streets)],
        uniforms,
    );
    const mine = createMineTrains(uniforms);
    const skySchool = createWhirls([skySchoolWhirl(map)], uniforms);
    const headlights = createHeadlights(uniforms, streets);
    const monorail = createMonorail(map, uniforms);
    const railroad = createRailroadTrains(line, uniforms);
    const trams = createTrams(map, uniforms);
    for (const each of [
        trains.mesh,
        mine.object,
        skySchool.object,
        monorail.object,
        railroad.object,
        headlights.object,
    ])
        each.name = 'trains';
    trams.object.name = 'trams';
    const hours: RideHours = together([
        ...trains.hours,
        ...headlights.hours,
        keepHours('Big Thunder Mountain', mine.move),
        keepHours('Disneyland Monorail', monorail.move),
        keepHours('Disneyland Railroad', railroad.move),
    ]);
    return {
        object: new Group().add(
            rails.build(uniforms),
            posts,
            trains.mesh,
            mine.object,
            skySchool.object,
            headlights.object,
            monorail.object,
            createRailroadBed(line, uniforms),
            railroad.object,
            trams.object,
        ),
        move(seconds) {
            trains.free(seconds);
            hours.move(seconds);
            skySchool.move(seconds);
            trams.move(seconds);
        },
        show(looks) {
            hours.show(looks);
            skySchool.show(looks);
        },
        board(key) {
            hours.board(key && RIDE_ALONGS[key].ride);
            skySchool.board(key === 'sky');
        },
    };
}
