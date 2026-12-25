import {
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Points,
    ShaderMaterial,
    Triangle,
    Vector2,
    Vector3,
    Vector4,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import { dryWalks } from './dry-land';
import type { Uniforms } from './materials';
import { landFootprints } from './land-footprints';
import { contains, extent, points, ring, segments, triangles } from './outline';
import { CLOTHES, PERSON_DOT, PERSON_LIGHT } from './people';
import { OVAL_WALK, RAISED_AT, keepsToEnds, onQueueBridge } from './raised-ways';
import { between, pick, type Random } from './random';
import { createZones, type Zones } from './zones';

type Spot = readonly [x: number, z: number];

const PLACES = ['dl', 'dca', 'gates', 'downtown'] as const;
export type Place = (typeof PLACES)[number];
export type Amounts = Readonly<Record<Place, number>>;

export interface Walker {
    readonly from: Spot;
    readonly to: Spot;
    readonly place: Place;
}
export interface Crowd {
    readonly object: Object3D;
    setAmount(amounts: Amounts): void;
    setLimit(people: number): void;
    showing(): Amounts;
}

interface Gait {
    readonly start: number;
    readonly speed: number;
    readonly rank: number;
    readonly place: Place;
}

const PATH_WIDTH = 0.7;
// How wide a line guests keep to on the raised ways, clear of the rails.
const BETWEEN_RAILS = { bridge: 0.18, oval: 0.32 } as const;
const NEAR_RIDE = 11;
const QUIET = 0.05;
// The shopping street is broad, but the map has only a thin line down its middle.
const DOWNTOWN_SHARE = 4;
// Everyone passes through each park's entrance street.
const ENTRANCE_SHARE = 2;

const inBox =
    (x0: number, x1: number, z0: number, z1: number) =>
    (x: number, z: number): boolean =>
        x >= x0 && x <= x1 && z >= z0 && z <= z1;

// The shopping street runs from the hotels in the west to the plaza between the two park gates.
export const inDowntown = inBox(-46, -14, -2.5, 5.5);
const inEsplanade = inBox(-14, 8, -6, 5);

interface Stretch {
    readonly weight: number;
    readonly place: Place;
    walk(random: Random): readonly [Spot, Spot];
}

function placeAt(x: number, z: number): Place {
    if (inDowntown(x, z)) return 'downtown';
    if (inEsplanade(x, z)) return 'gates';
    return z < 0 ? 'dl' : 'dca';
}

function busyness(zones: Zones, x: number, z: number): number {
    if (inDowntown(x, z)) return DOWNTOWN_SHARE;
    if (/^(street|buena)$/.test(zones.zoneAt(x, z))) return ENTRANCE_SHARE;
    const busy = inEsplanade(x, z) || zones.nearest(x, z).distance < NEAR_RIDE;
    return busy ? 1 : QUIET;
}

function pathStretch(from: Vector2, to: Vector2, zones: Zones, width = PATH_WIDTH): Stretch {
    const middle = from.clone().lerp(to, 0.5);
    const along = to.clone().sub(from);
    const side = new Vector2(-along.y, along.x).normalize();
    return {
        weight: along.length() * PATH_WIDTH * busyness(zones, middle.x, middle.y),
        place: placeAt(middle.x, middle.y),
        walk(random) {
            const shift = side.clone().multiplyScalar(between(random, -0.5, 0.5) * width);
            const [a, b] = random() < 0.5 ? [from, to] : [to, from];
            return [
                [a.x + shift.x, a.y + shift.y],
                [b.x + shift.x, b.y + shift.y],
            ];
        },
    };
}

// Both ends of a walk share a triangle, so the line between them never leaves the plaza.
function plazaStretch(corners: readonly [Vector2, Vector2, Vector2], zones: Zones): Stretch {
    const [a, b, c] = corners;
    const flat = ({ x, y }: Vector2) => new Vector3(x, 0, y);
    const triangle = new Triangle(flat(a), flat(b), flat(c));
    const middle = triangle.getMidpoint(new Vector3());
    const somewhere = (random: Random): Spot => {
        const [p, q] = [Math.sqrt(random()), random()];
        const [u, v, w] = [1 - p, p * (1 - q), p * q];
        return [a.x * u + b.x * v + c.x * w, a.y * u + b.y * v + c.y * w];
    };
    return {
        weight: triangle.getArea() * busyness(zones, middle.x, middle.z),
        place: placeAt(middle.x, middle.z),
        walk: (random) => [somewhere(random), somewhere(random)],
    };
}

function stretches(map: ResortMap): readonly Stretch[] {
    const zones = createZones(map);
    const paths = map.paths.flatMap(segments).map(([from, to]) => {
        const middle = from.clone().lerp(to, 0.5);
        const narrow = onQueueBridge(middle.x, middle.y);
        return pathStretch(from, to, zones, narrow ? BETWEEN_RAILS.bridge : PATH_WIDTH);
    });
    const oval = OVAL_WALK.map(([from, to]) =>
        pathStretch(new Vector2(...from), new Vector2(...to), zones, BETWEEN_RAILS.oval),
    );
    const plazas = map.plazas
        .flatMap((outline) => triangles(ring(outline)))
        .map((corners) => plazaStretch(corners, zones));
    return [...paths, ...oval, ...plazas];
}

function firstAbove(sorted: readonly number[], value: number): number {
    let [low, high] = [0, sorted.length - 1];
    while (low < high) {
        const middle = (low + high) >> 1;
        if ((sorted[middle] ?? 0) > value) high = middle;
        else low = middle + 1;
    }
    return low;
}

const MOST_TRIES = 200;
const HOUSE_STEP = 0.04;

function outsideHouses(map: ResortMap): (from: Spot, to: Spot) => boolean {
    const houses = landFootprints(map).map((outline) => ({
        corners: points(outline),
        box: extent(points(outline)),
    }));
    const inside = (x: number, z: number) =>
        houses.some(
            ({ corners, box: { x0, x1, z0, z1 } }) =>
                x > x0 && x < x1 && z > z0 && z < z1 && contains(corners, x, z),
        );
    return ([x0, z0], [x1, z1]) => {
        const steps = Math.max(40, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / HOUSE_STEP));
        return Array.from({ length: steps + 1 }, (_, i) => i / steps).every(
            (t) => !inside(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t),
        );
    };
}

export function walkers(map: ResortMap, random: Random, count: number): readonly Walker[] {
    const places = stretches(map);
    let total = 0;
    const ends = places.map(({ weight }) => (total += weight));
    const staysDry = dryWalks(map);
    const staysOutside = outsideHouses(map);
    const sensible = ({ from, to }: Walker) =>
        staysDry(from, to) && keepsToEnds(from, to) && staysOutside(from, to);
    const walker = (): Walker => {
        const stretch = places[firstAbove(ends, random() * total)] ?? places[0];
        if (!stretch) throw new Error('The map has nowhere to walk');
        const [from, to] = stretch.walk(random);
        return { from, to, place: stretch.place };
    };
    return Array.from({ length: count }, () => {
        let next = walker();
        for (let tries = 0; tries < MOST_TRIES && !sensible(next); tries++) next = walker();
        return next;
    });
}

const VERTEX = `
attribute vec4 walk, gait;
attribute vec3 color;
varying vec3 vColour;
uniform float time, pointSize;
uniform vec4 amount;
${PERSON_LIGHT}
${RAISED_AT}
void main() {
    float along = fract(gait.x + time * gait.y);
    vec2 at = mix(walk.xy, walk.zw, along);
    vec3 world = vec3(at.x, raisedAt(at) + .12 + .03 * abs(sin(time * 5. + gait.x * 60.)), at.y);
    vec4 view = modelViewMatrix * vec4(world, 1.);
    float shown = step(gait.z + .0001, amount[int(gait.w + .5)]);
    // People shrink away at the end of a stretch, so nobody blinks from one end to the other.
    float size = smoothstep(0., .04, along) * (1. - smoothstep(.96, 1., along));
    vColour = personLight(color, world);
    gl_Position = shown > .5 ? projectionMatrix * view : vec4(0., 0., -2., 1.);
    gl_PointSize = clamp(.13 * pointSize / -view.z, 1.3, 9.) * size;
}`;

function createGaits(people: readonly Walker[], random: Random): readonly Gait[] {
    return people.map(({ from, to, place }) => {
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const speed = between(random, 0.05, 0.12) / Math.max(length, 0.3);
        return { start: random(), speed, rank: random(), place };
    });
}

function crowdGeometry(
    people: readonly Walker[],
    gaits: readonly Gait[],
    random: Random,
): BufferGeometry {
    const geometry = new BufferGeometry();
    const put = (name: string, size: number, values: number[]) =>
        geometry.setAttribute(name, new Float32BufferAttribute(values, size));
    put(
        'position',
        3,
        people.flatMap(({ from: [x, z] }) => [x, 0.12, z]),
    );
    put(
        'walk',
        4,
        people.flatMap(({ from, to }) => [...from, ...to]),
    );
    put(
        'gait',
        4,
        gaits.flatMap((g) => [g.start, g.speed, g.rank, PLACES.indexOf(g.place)]),
    );
    put(
        'color',
        3,
        people.flatMap(() => new Color(pick(random, CLOTHES)).toArray()),
    );
    return geometry;
}

export function createCrowd(
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
    count: number,
): Crowd {
    const people = walkers(map, random, count);
    const gaits = createGaits(people, random);
    const geometry = crowdGeometry(people, gaits, random);
    const amount = { value: new Vector4() };
    let shown: Amounts = { dl: 0, dca: 0, gates: 0, downtown: 0 };
    const { time, pointSize, ambient, sunColour, lampMap, night, lamps } = uniforms;
    const material = new ShaderMaterial({
        uniforms: { time, pointSize, ambient, sunColour, lampMap, night, lamps, amount },
        vertexShader: VERTEX,
        fragmentShader: PERSON_DOT,
    });
    const object = new Points(geometry, material);
    object.frustumCulled = false;
    const showing = (place: Place) =>
        gaits.filter((gait) => gait.place === place && gait.rank < shown[place]).length;
    return {
        object,
        setAmount(amounts) {
            shown = amounts;
            amount.value.set(amounts.dl, amounts.dca, amounts.gates, amounts.downtown);
        },
        setLimit: (people) => geometry.setDrawRange(0, people),
        showing: () => ({
            dl: showing('dl'),
            dca: showing('dca'),
            gates: showing('gates'),
            downtown: showing('downtown'),
        }),
    };
}
