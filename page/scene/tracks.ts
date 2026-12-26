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
import {
    GADGET_RED,
    GADGET_TRAIN,
    gadgetCurve,
    isGadgetLoop,
    isGadgetSiding,
} from './gadget-coaster';
import { instanced, type Instance } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { points } from './outline';
import { createMonorail } from './monorail';
import { createPieces } from './pieces';
import { curveOf, railroadCurve, type Profile } from './railroad-line';

interface Posts {
    readonly gap: number;
    readonly width: number;
    readonly colour?: string;
    // How far from the middle of a lower piece of the same track they have to stand.
    readonly clear?: number;
}
interface Track {
    readonly curve: CatmullRomCurve3;
    readonly closed: boolean;
    readonly radius: number;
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
}

const FORWARD = new Vector3(0, 0, 1);
// Big Thunder Mountain's, which has a track of its own.
const MINE_TRAIN: Train = {
    speed: 1.3,
    colours: ['#b3242c', '#d88a2a'],
    cars: 6,
    size: 0.25,
    lift: 0.09,
};

// The map has no track heights, so hills are invented, tallest on the longest coaster.
function coasterHeight(line: Flat, longest: boolean): Profile {
    const corners = points(line);
    const centre = corners.reduce((sum, { y }) => sum + y, 0) / corners.length;
    return longest
        ? (x, z) => 0.5 + 3 * (0.5 + 0.5 * Math.sin(x * 0.42 + 1.1) * Math.cos(z * 0.55)) ** 1.3
        : (x, z) => 0.45 + 0.75 * (1 + Math.sin(x * 1.1 + centre) * Math.cos(z * 0.9));
}

function gadgetCoaster(line: Flat): Track {
    return {
        curve: gadgetCurve(line),
        closed: true,
        radius: 0.026,
        colour: GADGET_RED,
        posts: { gap: 0.62, width: 0.045, colour: '#e0522e', clear: 0.13 },
        train: { speed: 0.8, colours: GADGET_TRAIN, cars: 6, size: 0.22, lift: 0.075 },
    };
}

function coaster(line: Flat, i: number): Track {
    if (isGadgetLoop(line)) return gadgetCoaster(line);

    const longest = i === 0;
    const curve = curveOf(line, coasterHeight(line, longest), false);
    const track = {
        curve,
        closed: false,
        radius: longest ? 0.075 : 0.05,
        colour: longest ? '#e4473a' : i === 1 ? '#7d5236' : '#c9b07a',
        posts: { gap: longest ? 1 : 1.3, width: 0.035 },
    };
    if (curve.getLength() <= 18) return track;
    const [speed, colour] = longest ? [2.4, '#f2f2ee'] : [1.5, '#e8b23a'];
    return { ...track, train: { speed, colours: [colour, colour], cars: 5, size: 0.32 } };
}

function layTracks({ railroad, coasters }: ResortMap): readonly Track[] {
    const park: Track = {
        curve: railroadCurve(railroad),
        closed: true,
        radius: 0.09,
        colour: '#6b4a36',
        train: { speed: 0.35, colours: ['#b8392e', '#b8392e'], cars: 7, size: 0.62 },
    };
    const rides = coasters.filter((line) => line.length >= 8 && !isGadgetSiding(line)).map(coaster);
    return [park, ...rides];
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
    return supportSpots(track).map(({ x, y, z }) => ({
        at: [x, 0, z],
        size: [posts.width, y, posts.width],
        colour: new Color(posts.colour ?? '#e3e0d6'),
    }));
}

interface Car {
    readonly curve: CatmullRomCurve3;
    readonly speed: number;
    readonly offset: number;
    readonly size: Vector3;
    readonly colour: Color;
    readonly lift: number;
}

function carsOf({ curve, train }: Pick<Track, 'curve' | 'train'>): Car[] {
    if (!train) return [];
    const { speed, colours, cars, size, lift = 0.2 } = train;
    const length = curve.getLength();
    return Array.from({ length: cars }, (_, i) => ({
        curve,
        speed: speed / length,
        offset: (i * size * 1.2) / length,
        size: new Vector3(size * 0.5, size * 0.52, size * 1.02),
        colour: new Color(colours[i ? 1 : 0]),
        lift,
    }));
}

function createTrains(cars: readonly Car[], uniforms: Uniforms) {
    const material = litMaterial(uniforms, { surface: 'plain' });
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, cars.length);
    cars.forEach(({ colour }, i) => mesh.setColorAt(i, colour));
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    const [at, ahead] = [new Vector3(), new Vector3()];
    const [rotation, matrix] = [new Quaternion(), new Matrix4()];
    const move = (seconds: number) => {
        cars.forEach(({ curve, speed, offset, size, lift }, i) => {
            const along = (((seconds * speed - offset) % 1) + 1) % 1;
            curve.getPointAt(along, at);
            curve.getTangentAt(along, ahead);
            at.y += lift;
            rotation.setFromUnitVectors(FORWARD, ahead);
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
    for (const { curve, closed, radius, colour } of tracks) {
        const steps = Math.min(1200, curve.points.length * 6);
        put(new TubeGeometry(curve, steps, radius, 5, closed), colour, [0, 0, 0]);
    }
    const posts = instanced(
        new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        litMaterial(uniforms, { surface: 'plain' }),
        tracks.flatMap(supports),
    );
    const mine = { curve: thunderCurve(), train: MINE_TRAIN };
    const trains = createTrains([...tracks, mine].flatMap(carsOf), uniforms);
    const monorail = createMonorail(map, uniforms);
    return {
        object: new Group().add(rails.build(uniforms), posts, trains.mesh, monorail.object),
        move(seconds) {
            trains.move(seconds);
            monorail.move(seconds);
        },
    };
}
