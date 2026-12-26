import {
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Points,
    ShaderMaterial,
    Triangle,
    Vector2,
    Vector3,
    type Object3D,
} from 'three';

import type { RideLook } from '../../shared/park-now';
import type { Flat, ResortMap } from '../map/types';
import { dryWalks } from './dry-land';
import { filedBoxes } from './filed-boxes';
import { keepsOffRails } from './keep-off-rails';
import { keepsOffTramway } from './keep-off-tramway';
import type { Uniforms } from './materials';
import { landFootprints } from './land-footprints';
import { contains, extent, points, ring, segments, triangles, type Ring } from './outline';
import { missesWalls } from './plain-walls';
import { CLOTHES, PERSON_DOT, PERSON_LIGHT } from './people';
import {
    EXTRA_WALKS,
    OVAL_WALK,
    RAISED_AT,
    bridgeWidth,
    keepsToEnds,
    raisedAt,
} from './raised-ways';
import { between, pick, type Random } from './random';
import { trunkFootprints } from './street-trees';
import { createZones, type Zones } from './zones';

type Spot = readonly [x: number, z: number];

const PLACES = ['dl', 'dca', 'gates', 'downtown', 'island'] as const;
export type Place = (typeof PLACES)[number];
export type Amounts = Readonly<Record<Place, number>>;

export interface Walker {
    readonly from: Spot;
    readonly to: Spot;
    readonly place: Place;
    // Keeps to the ground where a deck passes overhead.
    readonly under?: true;
}

// How high somebody stands above the ground at a point of their walk.
export const standsAt = ({ under }: Walker, x: number, z: number): number =>
    under ? 0 : raisedAt(x, z);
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
    readonly under?: true;
}

const PATH_WIDTH = 0.7;
// How wide a line guests keep to on the oval, and how far from a bridge's rails they stay.
const OVAL_LINE = 0.32;
const FROM_RAILS = 0.06;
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
// Guests reach Tom Sawyer Island only by its raft, so it empties while the island is closed.
const ISLAND_RIDE = '07952343-3498-404b-8337-734de9a185c1';
const ON_ISLAND = [-20.45, -32.62] as const;
const SHUT: ReadonlySet<RideLook['kind']> = new Set(['closed', 'no-forecast']);

export function islandShare(rides: readonly RideLook[], park: number): number {
    const island = rides.find(({ id }) => id === ISLAND_RIDE);
    return island && SHUT.has(island.kind) ? 0 : park;
}

export function islandOutline({ water }: Pick<ResortMap, 'water'>): Flat {
    const shores = water.flatMap(({ holes }) => holes);
    return shores.find((shore) => contains(ring(shore), ...ON_ISLAND)) ?? [];
}

interface Stretch {
    readonly weight: number;
    readonly place: Place;
    readonly under?: true;
    walk(random: Random): readonly [Spot, Spot];
}

function placeAt(island: Ring, x: number, z: number): Place {
    if (contains(island, x, z)) return 'island';
    if (inDowntown(x, z)) return 'downtown';
    if (inEsplanade(x, z)) return 'gates';
    return z < 0 ? 'dl' : 'dca';
}

function busyness(zones: Zones, x: number, z: number): number {
    if (inDowntown(x, z)) return DOWNTOWN_SHARE;
    if (/^(street|buena)$/.test(zones.zoneAt(x, z))) return ENTRANCE_SHARE;
    // San Fransokyo Square is all restaurants and shops, with no ride to draw its guests.
    const square = zones.zoneAt(x, z) === 'fransokyo';
    const busy = square || inEsplanade(x, z) || zones.nearest(x, z).distance < NEAR_RIDE;
    return busy ? 1 : QUIET;
}

interface Lands {
    readonly zones: Zones;
    readonly island: Ring;
}

function pathStretch(
    from: Vector2,
    to: Vector2,
    { zones, island }: Lands,
    width = PATH_WIDTH,
): Stretch {
    const middle = from.clone().lerp(to, 0.5);
    const along = to.clone().sub(from);
    const side = new Vector2(-along.y, along.x).normalize();
    return {
        weight: along.length() * PATH_WIDTH * busyness(zones, middle.x, middle.y),
        place: placeAt(island, middle.x, middle.y),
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
function plazaStretch(
    corners: readonly [Vector2, Vector2, Vector2],
    { zones, island }: Lands,
): Stretch {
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
        place: placeAt(island, middle.x, middle.z),
        walk: (random) => [somewhere(random), somewhere(random)],
    };
}

function stretches(map: ResortMap): readonly Stretch[] {
    const lands = { zones: createZones(map), island: ring(islandOutline(map)) };
    const paths = map.paths.flatMap(segments).map(([from, to]) => {
        const middle = from.clone().lerp(to, 0.5);
        const bridge = bridgeWidth(middle.x, middle.y);
        return pathStretch(from, to, lands, bridge ? bridge - 2 * FROM_RAILS : PATH_WIDTH);
    });
    const oval = OVAL_WALK.map(([from, to]) =>
        pathStretch(new Vector2(...from), new Vector2(...to), lands, OVAL_LINE),
    );
    const extra = EXTRA_WALKS.flatMap(({ line, width, under, weight = 1 }) =>
        segments(line.flat()).map(([from, to]) => {
            const stretch = pathStretch(from, to, lands, width);
            return { ...stretch, weight: stretch.weight * weight, ...(under && { under }) };
        }),
    );
    const plazas = map.plazas
        .flatMap((outline) => triangles(ring(outline)))
        .map((corners) => plazaStretch(corners, lands));
    return [...paths, ...oval, ...extra, ...plazas];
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
// How far each side of their middle people need room.
const SHOULDER = 0.035;
// How far people reach past either end of their walk.
const TOES = 0.02;

function outsideHouses(map: ResortMap): (from: Spot, to: Spot) => boolean {
    const houses = filedBoxes(
        [...landFootprints(map), ...trunkFootprints()].map((outline) => ({
            corners: points(outline),
            box: extent(points(outline)),
        })),
    );
    return ([x0, z0], [x1, z1]) => {
        const [west, east] = [Math.min(x0, x1) - SHOULDER, Math.max(x0, x1) + SHOULDER];
        const [north, south] = [Math.min(z0, z1) - SHOULDER, Math.max(z0, z1) + SHOULDER];
        const near = houses(west, east, north, south).filter(
            ({ box }) => box.x1 > west && box.x0 < east && box.z1 > north && box.z0 < south,
        );
        if (near.length === 0) return true;
        const inside = (x: number, z: number) =>
            near.some(
                ({ corners, box }) =>
                    x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1 && contains(corners, x, z),
            );
        const length = Math.hypot(x1 - x0, z1 - z0);
        const steps = Math.max(40, Math.ceil(length / HOUSE_STEP));
        const toes = TOES / (length || 1);
        const [sideX, sideZ] = [(z0 - z1) / (length || 1), (x1 - x0) / (length || 1)];
        return [0, -SHOULDER, SHOULDER].every((out) =>
            Array.from({ length: steps + 1 }, (_, i) => (i / steps) * (1 + 2 * toes) - toes).every(
                (t) => !inside(x0 + (x1 - x0) * t + sideX * out, z0 + (z1 - z0) * t + sideZ * out),
            ),
        );
    };
}

// Tells whether a straight walk stays dry, on its deck, and out of everything solid.
export function clearWalks(map: ResortMap): (from: Spot, to: Spot, under?: true) => boolean {
    const staysDry = dryWalks(map);
    const staysOutside = outsideHouses(map);
    const misses = missesWalls(map);
    const offTramway = keepsOffTramway(map);
    return (from, to, under) =>
        staysDry(from, to) &&
        staysOutside(from, to) &&
        keepsOffRails(from, to) &&
        offTramway(from, to) &&
        misses(from, to) &&
        (under || keepsToEnds(from, to));
}

export function walkers(map: ResortMap, random: Random, count: number): readonly Walker[] {
    const places = stretches(map);
    let total = 0;
    const ends = places.map(({ weight }) => (total += weight));
    const clear = clearWalks(map);
    const walker = (): Walker => {
        const stretch = places[firstAbove(ends, random() * total)] ?? places[0];
        if (!stretch) throw new Error('The map has nowhere to walk');
        const [from, to] = stretch.walk(random);
        const { place, under } = stretch;
        return { from, to, place, ...(under && { under }) };
    };
    return Array.from({ length: count }, () => {
        let next = walker();
        for (let tries = 0; tries < MOST_TRIES && !clear(next.from, next.to, next.under); tries++)
            next = walker();
        return next;
    });
}

// Added to the place of guests who keep to the ground below a deck.
const UNDER = 8;

const VERTEX = `
attribute vec4 walk, gait;
attribute vec3 color;
varying vec3 vColour;
uniform float time, pointSize;
uniform float amount[${PLACES.length}];
${PERSON_LIGHT}
${RAISED_AT}
void main() {
    float along = fract(gait.x + time * gait.y);
    vec2 at = mix(walk.xy, walk.zw, along);
    float under = step(${UNDER - 1}.5, gait.w);
    vec3 world = vec3(at.x, (1. - under) * raisedAt(at) + .12 + .03 * abs(sin(time * 5. + gait.x * 60.)), at.y);
    vec4 view = modelViewMatrix * vec4(world, 1.);
    float shown = step(gait.z + .0001, amount[int(gait.w - under * ${UNDER}. + .5)]);
    // People shrink away at the end of a stretch, so nobody blinks from one end to the other.
    float size = smoothstep(0., .04, along) * (1. - smoothstep(.96, 1., along));
    vColour = personLight(color, world);
    gl_Position = shown > .5 ? projectionMatrix * view : vec4(0., 0., -2., 1.);
    gl_PointSize = clamp(.13 * pointSize / -view.z, 1.3, 9.) * size;
}`;

function createGaits(people: readonly Walker[], random: Random): readonly Gait[] {
    return people.map(({ from, to, place, under }) => {
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const speed = between(random, 0.05, 0.12) / Math.max(length, 0.3);
        return { start: random(), speed, rank: random(), place, ...(under && { under }) };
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
        gaits.flatMap(({ start, speed, rank, place, under }) => [
            start,
            speed,
            rank,
            PLACES.indexOf(place) + (under ? UNDER : 0),
        ]),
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
    const amount = { value: PLACES.map(() => 0) };
    let shown: Amounts = { dl: 0, dca: 0, gates: 0, downtown: 0, island: 0 };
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
            amount.value = PLACES.map((place) => amounts[place]);
        },
        setLimit: (people) => geometry.setDrawRange(0, people),
        showing: () => ({
            dl: showing('dl'),
            dca: showing('dca'),
            gates: showing('gates'),
            downtown: showing('downtown'),
            island: showing('island'),
        }),
    };
}
