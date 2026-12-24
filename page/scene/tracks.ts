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
import { instanced, type Instance } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { points, segments } from './outline';
import { trackHeight } from './embankment';
import { createPieces } from './pieces';

type Profile = (x: number, z: number) => number;
interface Track {
    readonly curve: CatmullRomCurve3;
    readonly closed: boolean;
    readonly radius: number;
    readonly colour: string;
    readonly posts?: { readonly gap: number; readonly width: number };
    readonly train?: {
        readonly speed: number;
        readonly colour: string;
        readonly cars: number;
        readonly size: number;
    };
}

const FORWARD = new Vector3(0, 0, 1);
const CAR_LIFT = 0.2;

function curveOf(line: Flat, height: Profile, closed: boolean): CatmullRomCurve3 {
    const corners = points(line).map(({ x, y }) => new Vector3(x, height(x, y), y));
    // A closed curve joins its own ends, so the repeated last point would make a kink.
    if (closed) corners.pop();
    return new CatmullRomCurve3(corners, closed, 'centripetal');
}

// Long straights have no points between their ends, where the track may need to rise.
function divided(line: Flat): Flat {
    return segments(line).flatMap(([from, to], i, all) => {
        const count = Math.ceil(from.distanceTo(to) / 0.8);
        const steps = Array.from({ length: count }, (_, j) => from.clone().lerp(to, j / count));
        const last = i === all.length - 1 ? [to] : [];
        return [...steps, ...last].flatMap(({ x, y }) => [x, y]);
    });
}

// The map has no track heights, so hills are invented, tallest on the longest coaster.
function coasterHeight(line: Flat, longest: boolean): Profile {
    const corners = points(line);
    const centre = corners.reduce((sum, { y }) => sum + y, 0) / corners.length;
    return longest
        ? (x, z) => 0.5 + 3 * (0.5 + 0.5 * Math.sin(x * 0.42 + 1.1) * Math.cos(z * 0.55)) ** 1.3
        : (x, z) => 0.45 + 0.75 * (1 + Math.sin(x * 1.1 + centre) * Math.cos(z * 0.9));
}

function coaster(line: Flat, i: number): Track {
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
    return { ...track, train: { speed, colour, cars: 5, size: 0.32 } };
}

function layTracks({ railroad, monorail: [monorail], coasters }: ResortMap): readonly Track[] {
    const park: Track = {
        curve: curveOf(divided(railroad), trackHeight, true),
        closed: true,
        radius: 0.09,
        colour: '#6b4a36',
        train: { speed: 0.35, colour: '#b8392e', cars: 7, size: 0.62 },
    };
    const beam: Track | undefined = monorail && {
        curve: curveOf(monorail, () => 1.15, true),
        closed: true,
        radius: 0.11,
        colour: '#d9dcd8',
        posts: { gap: 2.4, width: 0.13 },
        train: { speed: 0.8, colour: '#d8322a', cars: 7, size: 0.62 },
    };
    const rides = coasters.filter((line) => line.length >= 8).map(coaster);
    return [park, ...(beam ? [beam] : []), ...rides];
}

function supports({ curve, posts }: Track): Instance[] {
    if (!posts) return [];
    const count = Math.floor(curve.getLength() / posts.gap);
    return Array.from({ length: count }, (_, i) => curve.getPointAt(i / count))
        .filter(({ y }) => y > 0.3)
        .map(({ x, y, z }) => ({ at: [x, 0, z], size: [posts.width, y, posts.width] }));
}

interface Car {
    readonly curve: CatmullRomCurve3;
    readonly speed: number;
    readonly offset: number;
    readonly size: Vector3;
    readonly colour: Color;
}

function carsOf({ curve, train }: Track): Car[] {
    if (!train) return [];
    const { speed, colour, cars, size } = train;
    const length = curve.getLength();
    return Array.from({ length: cars }, (_, i) => ({
        curve,
        speed: speed / length,
        offset: (i * size * 1.2) / length,
        size: new Vector3(size * 0.5, size * 0.52, size * 1.02),
        colour: new Color(colour),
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
        cars.forEach(({ curve, speed, offset, size }, i) => {
            const along = (((seconds * speed - offset) % 1) + 1) % 1;
            curve.getPointAt(along, at);
            curve.getTangentAt(along, ahead);
            at.y += CAR_LIFT;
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
        litMaterial(uniforms, { surface: 'plain', colour: '#e3e0d6' }),
        tracks.flatMap(supports),
    );
    const trains = createTrains(tracks.flatMap(carsOf), uniforms);
    return {
        object: new Group().add(rails.build(uniforms), posts, trains.mesh),
        move: trains.move,
    };
}
