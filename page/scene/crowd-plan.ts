import { Color } from 'three';

import type { RideLook } from '../../shared/park-now';
import type { Flat, ResortMap } from '../map/types';
import { nearRides, type NearRide } from './crowd-pull';
import { dryWalks } from './dry-land';
import { filedBoxes } from './filed-boxes';
import { keepsOffBuses } from './keep-off-buses';
import { keepsOffRails } from './keep-off-rails';
import { keepsOffTramway } from './keep-off-tramway';
import { landFootprints } from './land-footprints';
import { contains, extent, points, ring, type Ring } from './outline';
import { CLOTHES } from './people';
import { missesWalls } from './plain-walls';
import { keepsToEnds, raisedAt } from './raised-ways';
import { between, createRandom, pick, type Random } from './random';
import { onHotelGrounds } from './resort-grounds';
import { trunkFootprints } from './street-trees';
import { createTrips, legLength, tripLength, type Leg, type Trip } from './trips';
import { createWalkways } from './walkways';
import { lagoonBeds } from './waterfront-paving';
import { createZones, type Zones } from './zones';

type Spot = readonly [x: number, z: number];

const PLACES = ['dl', 'dca', 'gates', 'downtown', 'island', 'redwood'] as const;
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
// Tom Sawyer Island and the Redwood Creek Challenge Trail are walked through, so they empty while they are closed.
const WALKED_RIDES = {
    island: '07952343-3498-404b-8337-734de9a185c1',
    redwood: 'c9803366-6f37-4406-82af-7692357e3ca9',
} as const;
const ON_ISLAND = [-20.45, -32.62] as const;
const SHUT: ReadonlySet<RideLook['kind']> = new Set(['closed', 'no-forecast']);

export function openShare(
    place: keyof typeof WALKED_RIDES,
    rides: readonly RideLook[],
    park: number,
): number {
    const ride = rides.find(({ id }) => id === WALKED_RIDES[place]);
    return ride && SHUT.has(ride.kind) ? 0 : park;
}

// Drawn between the trail's own paths and the way past it to Grizzly River Run.
const TRAIL = ring([
    ...[-27.5, 20.2, -22.1, 20.2, -22.1, 24.3, -21.5, 25, -20.7, 26.1],
    ...[-19.4, 27.1, -19.4, 28.1, -27.5, 28.1],
]);

export function islandOutline({ water }: Pick<ResortMap, 'water'>): Flat {
    const shores = water.flatMap(({ holes }) => holes);
    return shores.find((shore) => contains(ring(shore), ...ON_ISLAND)) ?? [];
}

function placeAt(island: Ring, x: number, z: number): Place {
    if (contains(island, x, z)) return 'island';
    if (contains(TRAIL, x, z)) return 'redwood';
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

// A sharp corner can poke into somebody's way between two of the points that are tried along it.
function cutsCorner([x0, z0]: Spot, [x1, z1]: Spot, corners: Ring): boolean {
    const length = Math.hypot(x1 - x0, z1 - z0);
    if (length === 0) return false;
    const [dx, dz] = [(x1 - x0) / length, (z1 - z0) / length];
    return corners.some(({ x, y: z }) => {
        const along = (x - x0) * dx + (z - z0) * dz;
        const aside = (z - z0) * dx - (x - x0) * dz;
        return along > 0 && along < length && Math.abs(aside) < SHOULDER;
    });
}

function outsideHouses(map: ResortMap): (from: Spot, to: Spot) => boolean {
    const houses = filedBoxes(
        [
            ...landFootprints(map),
            ...map.surroundings.buildings.map(({ outline }) => outline),
            ...(map.added ?? []),
            ...trunkFootprints(),
            ...lagoonBeds(),
        ].map((outline) => ({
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
        if (near.some(({ corners }) => cutsCorner([x0, z0], [x1, z1], corners))) return false;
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

export interface Guest {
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

// The same on every device, because they take about a hundredth of the time that a picture does.
export const GUESTS = 13_800;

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

export interface Stop {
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

// Everything about the guests that can be worked out without a graphics card.
export interface CrowdPlan {
    readonly guests: readonly Guest[];
    readonly stops: readonly (readonly Stop[])[];
    readonly positions: Float32Array<ArrayBuffer>;
    readonly gaits: Float32Array<ArrayBuffer>;
    readonly colours: Float32Array<ArrayBuffer>;
}

export function planCrowd(map: ResortMap, seed: number, count: number): CrowdPlan {
    const random = createRandom(seed);
    const outing = planOuting(map, random, count);
    const { trips, guests } = outing;
    return {
        guests,
        stops: stopsOf(map, outing),
        positions: Float32Array.from(
            guests.flatMap(({ trip }) => {
                const [x, z] = trips[trip]?.[0]?.from ?? [0, 0];
                return [x, 0.12, z];
            }),
        ),
        gaits: Float32Array.from(
            guests.flatMap(({ start, speed, rank, trip }) => [start, speed, rank, trip]),
        ),
        colours: Float32Array.from(
            guests.flatMap(() => new Color(pick(random, CLOTHES)).toArray()),
        ),
    };
}
