import {
    BufferGeometry,
    Color,
    DataTexture,
    Float32BufferAttribute,
    FloatType,
    Points,
    RGBAFormat,
    ShaderMaterial,
    type Object3D,
} from 'three';

import type { RideLook } from '../../shared/park-now';
import type { Flat, ResortMap } from '../map/types';
import { nearRides, pullOf, type NearRide } from './crowd-pull';
import { dryWalks } from './dry-land';
import { filedBoxes } from './filed-boxes';
import { keepsOffBuses } from './keep-off-buses';
import { keepsOffRails } from './keep-off-rails';
import { keepsOffTramway } from './keep-off-tramway';
import type { Uniforms } from './materials';
import { landFootprints } from './land-footprints';
import { contains, extent, points, ring, type Ring } from './outline';
import { missesWalls } from './plain-walls';
import { CLOTHES, PERSON_DOT, PERSON_LIGHT } from './people';
import { RAISED_AT, keepsToEnds, raisedAt } from './raised-ways';
import { between, pick, type Random } from './random';
import { MAKE_WAY } from './make-way';
import { STEP_ASIDE } from './step-aside';
import { onHotelGrounds } from './resort-grounds';
import { trunkFootprints } from './street-trees';
import { createTrips, legLength, STOPS, tripLength, type Leg, type Trip } from './trips';
import { createWalkways } from './walkways';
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
    // Waits, where they are known, gather each park's guests around its busier rides.
    setAmount(amounts: Amounts, looks?: readonly RideLook[]): void;
    setLimit(people: number): void;
    showing(): Amounts;
}

const NEAR_RIDE = 11;
const QUIET = 0.05;
// The shopping street is broad, but the map has only a thin line down its middle.
const DOWNTOWN_SHARE = 5;
// Everyone passes through each park's entrance street.
const ENTRANCE_SHARE = 2;

const inBox =
    (x0: number, x1: number, z0: number, z1: number) =>
    (x: number, z: number): boolean =>
        x >= x0 && x <= x1 && z >= z0 && z <= z1;

// The shopping street runs from the hotels in the west to the plaza between the two park gates.
const inShoppingStreet = inBox(-46, -14, -2.5, 5.5);
export const inDowntown = (x: number, z: number): boolean =>
    inShoppingStreet(x, z) || onHotelGrounds(x, z);
// West of the monorail the map has every path between the shops, and the hotels' gardens.
const inWestShops = inBox(-62, -46, -9, 12.5);
const [WEST_SHARE, GARDEN_SHARE] = [1.5, 0.45];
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

function placeAt(island: Ring, x: number, z: number): Place {
    if (contains(island, x, z)) return 'island';
    if (inDowntown(x, z)) return 'downtown';
    if (inEsplanade(x, z)) return 'gates';
    return z < 0 ? 'dl' : 'dca';
}

function busyness(zones: Zones, x: number, z: number): number {
    if (inShoppingStreet(x, z)) return DOWNTOWN_SHARE;
    if (onHotelGrounds(x, z)) return inWestShops(x, z) ? WEST_SHARE : GARDEN_SHARE;
    if (/^(street|buena)$/.test(zones.zoneAt(x, z))) return ENTRANCE_SHARE;
    // San Fransokyo Square is all restaurants and shops, with no ride to draw its guests.
    const square = zones.zoneAt(x, z) === 'fransokyo';
    const busy = square || inEsplanade(x, z) || zones.nearest(x, z).distance < NEAR_RIDE;
    return busy ? 1 : QUIET;
}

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
        const steps = Math.max(8, Math.ceil(length / HOUSE_STEP));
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
type ClearWalk = (from: Spot, to: Spot, under?: true) => boolean;
// The crowd and the queues ask about the same map, which takes a while to prepare.
const prepared = new WeakMap<ResortMap, ClearWalk>();

export function clearWalks(map: ResortMap): ClearWalk {
    const known = prepared.get(map) ?? prepareWalks(map);
    prepared.set(map, known);
    return known;
}

function prepareWalks(map: ResortMap): ClearWalk {
    const staysDry = dryWalks(map);
    const staysOutside = outsideHouses(map);
    const misses = missesWalls(map);
    const offTramway = keepsOffTramway(map);
    const offBuses = keepsOffBuses(map);
    return (from, to, under) =>
        staysDry(from, to) &&
        staysOutside(from, to) &&
        keepsOffRails(from, to) &&
        offTramway(from, to) &&
        offBuses(from, to) &&
        misses(from, to) &&
        (under || keepsToEnds(from, to));
}

interface Guest {
    readonly trip: number;
    readonly start: number;
    readonly speed: number;
    readonly rank: number;
}
interface Outing {
    readonly trips: readonly Trip[];
    readonly guests: readonly Guest[];
    readonly placeOf: (leg: Leg) => Place;
}

// Enough different trips that nobody seems to follow anybody else.
const GUESTS_PER_TRIP = 7;

function planOuting(map: ResortMap, random: Random, count: number): Outing {
    const zones = createZones(map);
    const island = ring(islandOutline(map));
    const ways = createWalkways(map, (x, z) => busyness(zones, x, z));
    const wanted = Math.max(1, Math.ceil(count / GUESTS_PER_TRIP));
    const trips = createTrips(ways, clearWalks(map), random, wanted);
    const guests = Array.from({ length: count }, (_, i): Guest => {
        const trip = i % trips.length;
        const length = tripLength(trips[trip] ?? []);
        const speed = between(random, 0.05, 0.12) / Math.max(length, 0.3);
        return { trip, start: random(), speed, rank: random() };
    });
    const placeOf = ({ from, to }: Leg) =>
        placeAt(island, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
    return { trips, guests, placeOf };
}

function legAt(trip: Trip, share: number): Leg | undefined {
    let left = share * tripLength(trip);
    return trip.find((leg) => (left -= legLength(leg)) <= 0) ?? trip.at(-1);
}

// The stretch that each guest sets out on.
export function walkers(map: ResortMap, random: Random, count: number): readonly Walker[] {
    const { trips, guests, placeOf } = planOuting(map, random, count);
    return guests.flatMap(({ trip, start }) => {
        const leg = legAt(trips[trip] ?? [], start);
        return leg ? [{ ...leg, place: placeOf(leg) }] : [];
    });
}

// Added to a stop's crowding when the walk that starts there keeps to the ground below a deck.
const UNDER = 2;

export const CROWD_VERTEX = `
attribute vec4 gait;
attribute vec3 color;
varying vec3 vColour;
uniform float time, pointSize, guestCap;
uniform highp sampler2D trips;
${PERSON_LIGHT}
${RAISED_AT}
${STEP_ASIDE}
${MAKE_WAY}
void main() {
    float along = fract(gait.x + time * gait.y);
    int trip = int(gait.w + .5);
    // Finds the last stop already passed, by halving.
    int stop = 0;
    for (int jump = ${STOPS / 2}; jump > 0; jump /= 2)
        if (texelFetch(trips, ivec2(stop + jump, trip), 0).z <= along) stop += jump;
    vec4 from = texelFetch(trips, ivec2(stop, trip), 0);
    vec4 to = texelFetch(trips, ivec2(min(stop + 1, ${STOPS - 1}), trip), 0);
    float share = clamp((along - from.z) / max(to.z - from.z, .00001), 0., 1.);
    vec2 at = mix(from.xy, to.xy, share);
    vec3 aside = stepAside(at), way = makeWay(aside.xy);
    at = way.xy;
    float under = step(${UNDER - 0.5}, from.w);
    float crowding = mix(from.w - under * ${UNDER}., to.w - step(${UNDER - 0.5}, to.w) * ${UNDER}., share);
    vec3 world = vec3(at.x, (1. - under) * raisedAt(at) + .12 + .03 * abs(sin(time * 5. + gait.x * 60.)), at.y);
    vec4 view = modelViewMatrix * vec4(world, 1.);
    // Guests shrink away where it empties and at the end of a trip, so nobody blinks out.
    float size = smoothstep(0., .01, along) * (1. - smoothstep(.99, 1., along))
        * smoothstep(gait.z, gait.z + .03, crowding) * aside.z * way.z;
    vColour = personLight(color, world);
    gl_Position = size > .01 ? projectionMatrix * view : vec4(0., 0., -2., 1.);
    gl_PointSize = clamp(.13 * pointSize / -view.z, 1.3, guestCap) * size;
}`;

interface Stop {
    readonly spot: Spot;
    readonly share: number;
    readonly place: Place;
    readonly under: boolean;
    readonly near: readonly NearRide[];
}

// Rides draw on guests from so far off that everybody within a few metres can share an answer.
function ridesBySpot(map: ResortMap): (spot: Spot) => readonly NearRide[] {
    const known = new Map<string, readonly NearRide[]>();
    return ([x, z]) => {
        const [column, row] = [Math.round(x), Math.round(z)];
        const key = `${column},${row}`;
        const rides = known.get(key) ?? nearRides(map, column, row);
        known.set(key, rides);
        return rides;
    };
}

function stopsOf(map: ResortMap, { trips, placeOf }: Outing): readonly (readonly Stop[])[] {
    const ridesNear = ridesBySpot(map);
    return trips.map((trip) => {
        const total = tripLength(trip) || 1;
        let gone = 0;
        const stop = (spot: Spot, leg: Leg | undefined): Stop => ({
            spot,
            share: gone / total,
            place: leg ? placeOf(leg) : 'gates',
            under: leg?.under ?? false,
            near: ridesNear(spot),
        });
        const stops = trip.map((leg): Stop => {
            const here = stop(leg.from, leg);
            gone += legLength(leg);
            return here;
        });
        const last = trip.at(-1);
        gone = total;
        return [...stops, stop(last?.to ?? [0, 0], last)];
    });
}

function crowdGeometry({ trips, guests }: Outing, random: Random): BufferGeometry {
    const geometry = new BufferGeometry();
    const put = (name: string, size: number, values: number[]) =>
        geometry.setAttribute(name, new Float32BufferAttribute(values, size));
    put(
        'position',
        3,
        guests.flatMap(({ trip }) => {
            const [x, z] = trips[trip]?.[0]?.from ?? [0, 0];
            return [x, 0.12, z];
        }),
    );
    put(
        'gait',
        4,
        guests.flatMap(({ start, speed, rank, trip }) => [start, speed, rank, trip]),
    );
    put(
        'color',
        3,
        guests.flatMap(() => new Color(pick(random, CLOTHES)).toArray()),
    );
    return geometry;
}

const EVERY_RIDE_COUNTS: ReadonlySet<Place> = new Set(['dl', 'dca', 'island']);

export function createCrowd(
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
    count: number,
): Crowd {
    const outing = planOuting(map, random, count);
    const stops = stopsOf(map, outing);
    const table = new Float32Array(stops.length * STOPS * 4);
    const texture = new DataTexture(table, STOPS, stops.length, RGBAFormat, FloatType);
    const geometry = crowdGeometry(outing, random);
    const { time, pointSize, guestCap, ambient, sunColour, lampMap, night, lamps } = uniforms;
    const { vehicles, stretches, ropes } = uniforms;
    const material = new ShaderMaterial({
        uniforms: {
            ...{ time, pointSize, guestCap, ambient, sunColour, lampMap, night, lamps },
            ...{ vehicles, stretches, ropes },
            trips: { value: texture },
        },
        vertexShader: CROWD_VERTEX,
        fragmentShader: PERSON_DOT,
    });
    material.addEventListener('dispose', () => texture.dispose());
    const object = new Points(geometry, material);
    object.frustumCulled = false;
    let crowding = (_stop: Stop): number => 0;
    stops.forEach((trip, row) => {
        for (let i = 0; i < STOPS; i++) {
            const stop = trip[Math.min(i, trip.length - 1)];
            if (stop) table.set([...stop.spot, stop.share], (row * STOPS + i) * 4);
        }
    });

    function fill(): void {
        stops.forEach((trip, row) => {
            let level = 0;
            for (let i = 0; i < STOPS; i++) {
                const stop = trip[i];
                if (stop) level = crowding(stop) + (stop.under ? UNDER : 0);
                table[(row * STOPS + i) * 4 + 3] = level;
            }
        });
        texture.needsUpdate = true;
    }

    fill();
    return {
        object,
        setAmount(amounts, looks = []) {
            const pull = pullOf(looks);
            const pulls = new Map<readonly NearRide[], number>();
            const pullAt = (near: readonly NearRide[]) => {
                const known = pulls.get(near) ?? pull(near);
                pulls.set(near, known);
                return known;
            };
            crowding = ({ place, near }) =>
                Math.min(amounts[place] * (EVERY_RIDE_COUNTS.has(place) ? pullAt(near) : 1), 1);
            fill();
        },
        setLimit: (people) => geometry.setDrawRange(0, people),
        showing() {
            const counts = { dl: 0, dca: 0, gates: 0, downtown: 0, island: 0 };
            for (const { trip, start, rank } of outing.guests) {
                const stop = stops[trip]?.findLast(({ share }) => share <= start);
                if (stop && rank < crowding(stop)) counts[stop.place]++;
            }
            return counts;
        },
    };
}
