import { CatmullRomCurve3, Vector3 } from 'three';

import { HUB } from './hub-paving';

type Spot = readonly [x: number, z: number];

const MIDDLE = 0.39;
// The streetcar's rails, which run once each way over the same pair of rails along the street.
const TOWN_LOOP: readonly Spot[] = [
    [0.4, -12.2],
    [1.7, -12.22],
    [2.4, -12.95],
    [2.46, -13.8],
    [1.8, -14.75],
    [0.86, -15.62],
];
const HUB_RADIUS = 2.28;
// Round the hub from its south side by the west, between the two ends of the street.
const HUB_LOOP: readonly Spot[] = Array.from({ length: 13 }, (_, i) => {
    const angle = ((30 + i * 25) / 180) * Math.PI;
    return [HUB.x - Math.sin(angle) * HUB_RADIUS, HUB.z + Math.cos(angle) * HUB_RADIUS] as const;
});
const HOME: readonly Spot[] = [
    [-0.05, -15.62],
    [-0.95, -14.6],
    [-1.7, -13.6],
    [-1.62, -12.65],
    [-0.7, -12.22],
];
const STREET: readonly Spot[] = [
    -16.5, -16.8, -17.2, -18, -20, -22, -24, -26, -28, -29.1, -29.5, -29.8,
].map((z) => [MIDDLE, z]);

const curveOf = (spots: readonly Spot[]) => {
    const curve = new CatmullRomCurve3(
        spots.map(([x, z]) => new Vector3(x, 0, z)),
        true,
        'centripetal',
    );
    curve.arcLengthDivisions = 1200;
    return curve;
};

// Cars turn the other way at the hub, which keeps them to the right and never across the rails.
const roundTrip = (hub: readonly Spot[]) =>
    curveOf([...TOWN_LOOP, ...STREET, ...hub, ...STREET.toReversed(), ...HOME]);

const LANE = 0.3;
function lane(): CatmullRomCurve3 {
    const middle = roundTrip(HUB_LOOP.toReversed());
    const count = 150;
    return curveOf(
        Array.from({ length: count }, (_, i) => {
            const { x, z } = middle.getPointAt(i / count);
            const ahead = middle.getTangentAt(i / count);
            return [x - ahead.z * LANE, z + ahead.x * LANE] as const;
        }),
    );
}

export const RAILS = roundTrip(HUB_LOOP);
export const CAR_LANE = lane();
export const STREET_GAUGE = 0.092;

export interface StreetVehicle {
    readonly name: 'streetcar' | 'omnibus' | 'jitney' | 'engine';
    readonly curve: CatmullRomCurve3;
    readonly length: number;
    readonly width: number;
    readonly high: number;
    // How long a round trip takes, and how far into it this one is when the clock starts.
    readonly seconds: number;
    readonly start: number;
}

const onRails = { curve: RAILS, seconds: 300, start: 0.3 };
const inLane = { curve: CAR_LANE, seconds: 210 };
export const STREET_VEHICLES: readonly StreetVehicle[] = [
    { name: 'streetcar', length: 0.98, width: 0.2, high: 0.5, ...onRails },
    { name: 'omnibus', length: 0.66, width: 0.22, high: 0.59, ...inLane, start: 0 },
    { name: 'jitney', length: 0.42, width: 0.17, high: 0.36, ...inLane, start: 1 / 3 },
    { name: 'engine', length: 0.52, width: 0.18, high: 0.36, ...inLane, start: 2 / 3 },
];

const ease = (share: number) => share * share * (3 - 2 * share);
const WAIT = 0.05;

// The hub's stop faces the castle, half-way round by the clock though not quite by the metre.
const stopOf = (curve: CatmullRomCurve3) => {
    const count = 600;
    let best = 0;
    for (let i = 0; i < count; i++)
        if (curve.getPointAt(i / count).z < curve.getPointAt(best / count).z) best = i;
    return best / count;
};
const HUB_STOPS = new Map([RAILS, CAR_LANE].map((curve) => [curve, stopOf(curve)]));

// The share of its way that a vehicle has covered, waiting a while at both of its stops.
export function shareAt({ curve, seconds, start }: StreetVehicle, time: number): number {
    const trip = (((time / seconds + start) % 1) + 1) % 1;
    const hub = HUB_STOPS.get(curve) ?? 0.5;
    const half = trip < 0.5 ? trip * 2 : trip * 2 - 1;
    const under = ease(Math.min(1, Math.max(0, (half - WAIT) / (1 - 2 * WAIT))));
    return trip < 0.5 ? hub * under : hub + (1 - hub) * under;
}

export interface Placing {
    readonly at: Vector3;
    readonly ahead: Vector3;
}

// Where something that rolls on two axles stands, by the distance of its middle ahead of the vehicle's.
export function placeOn(
    { curve }: Pick<StreetVehicle, 'curve'>,
    share: number,
    forward: number,
    axles: number,
): Placing {
    const long = curve.getLength();
    const point = (metres: number) => curve.getPointAt((share + metres / long + 1) % 1);
    const [front, back] = [point(forward + axles / 2), point(forward - axles / 2)];
    return { at: front.clone().add(back).multiplyScalar(0.5), ahead: front.sub(back).normalize() };
}

const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    hourCycle: 'h23',
});
// The hours that the resort gives for them.
const [FIRST, LAST] = [8, 15];
export function vehiclesRunAt(ms: number): boolean {
    const hour = Number(clock.format(ms));
    return hour >= FIRST && hour < LAST;
}
