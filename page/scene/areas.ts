import type { Park } from '../../shared/contract';
import { LIFT, type Orbit } from './camera';

// Which names the map shows: the rides from close by, then the lands, then only the parks.
export type Tier = 'rides' | 'lands' | 'parks';

// How far away the camera is when the names change, and when the windows onto videos go.
export interface Zooms {
    readonly lands: number;
    readonly parks: number;
    readonly clips: number;
}
export const ZOOMS: Zooms = { lands: 46, parks: 112, clips: 38 };

// Keeps the names from flickering while the camera rests right where they change.
const STICKS = 0.06;

export function isBeyond(distance: number, limit: number, already: boolean): boolean {
    return distance > limit * (already ? 1 - STICKS : 1 + STICKS);
}

export function tierAt(distance: number, before: Tier, { lands, parks }: Zooms): Tier {
    if (isBeyond(distance, parks, before === 'parks')) return 'parks';
    return isBeyond(distance, lands, before !== 'rides') ? 'lands' : 'rides';
}

export interface AreaName {
    readonly name: string;
    readonly tiers: readonly Tier[];
    // Where its name stands on the map, and how high above the ground.
    readonly at: readonly [x: number, y: number, z: number];
    // A park is entered at its gates, and anywhere else is seen from this far away.
    readonly park?: Park;
    readonly distance: number;
    // Whether pressing it also opens a card about it, as a ride's name does.
    readonly hasCard?: true;
    // For a station: the ride whose card it opens, and that ride's name, which is all the map shows.
    readonly ride?: string;
    readonly label?: string;
    // A small place: its name gives way to every other, and no shared link is named for it.
    readonly minor?: true;
    // Which side it is looked at from and how steeply, where the usual view is blocked.
    readonly turn?: number;
    readonly tilt?: number;
}

export const DOWNTOWN = 'Downtown Disney';

const land = (name: string, x: number, z: number, y = 3, distance = 32): AreaName => ({
    name,
    tiers: ['lands'],
    at: [x, y, z],
    distance,
});

// Hotels keep their names from close by too, because no ride stands there to be named instead.
const hotel = (name: string, x: number, z: number, y: number, distance: number): AreaName => ({
    ...land(name, x, z, y, distance),
    tiers: ['rides', 'lands'],
    hasCard: true,
});

const station = (label: string, ride: string, where: string, x: number, z: number): AreaName => ({
    ...land(`${label}, ${where}`, x, z, 2.2, 26),
    tiers: ['rides'],
    hasCard: true,
    ride,
    label,
});
const spot = (name: string, x: number, z: number, y: number): AreaName => ({
    ...land(name, x, z, y, 9),
    tiers: ['rides'],
    minor: true,
});
const RAILROAD = ['Disneyland Railroad', 'e2d460e9-2bef-4613-b126-092ab7cb37e5'] as const;
const MONORAIL = ['Disneyland Monorail', '56d0bd6d-5106-4420-8f60-0005475c04c3'] as const;

export const AREAS: readonly AreaName[] = [
    { name: 'Disneyland Park', tiers: ['parks'], at: [-4, 6, -42], park: 'dl', distance: 22 },
    {
        name: 'Disney California Adventure',
        tiers: ['parks'],
        at: [-5, 5, 29],
        park: 'dca',
        distance: 22,
    },
    {
        name: DOWNTOWN,
        tiers: ['lands', 'parks'],
        at: [-33, 3, -2],
        distance: 33,
    },
    land('Main Street, U.S.A.', -0.5, -17),
    land('Adventureland', -9, -27),
    land('New Orleans Square', -23, -27.5),
    land('Bayou Country', -35, -34),
    land('Frontierland', -13, -40, 4),
    land("Star Wars: Galaxy's Edge", -27, -61, 5),
    land('Fantasyland', 0, -51),
    land("Mickey's Toontown", 2, -71),
    land('Tomorrowland', 15, -33, 4),
    land('Buena Vista Street', 0, 11),
    land('Hollywood Land', 16, 13, 4),
    land('Avengers Campus', 13, 28, 4),
    land('Cars Land', 1, 41, 4),
    land('Pixar Pier', -24, 49, 5),
    land('Paradise Gardens Park', -29, 35),
    land('San Fransokyo Square', -12, 38),
    land('Grizzly Peak', -14, 19, 6),
    hotel('Disneyland Hotel', -74, 2, 6.8, 38),
    hotel('Grand Californian Hotel', -29.5, 12.5, 4, 32),
    hotel('Pixar Place Hotel', -55, 32.5, 7.4, 32),
    spot('Lawn Pavilion & LIVE! Stage', -61.9, 2.25, 1.2),
    // The storefronts face north, away from the hotel above them, behind a row of trees.
    { ...spot('World of Disney', -20.2, 4.6, 0.8), turn: Math.PI, tilt: 0.8 },
    station(...RAILROAD, 'Main Street Station', 0, -9),
    station(...RAILROAD, 'New Orleans Square Station', -26.8, -23),
    station(...RAILROAD, 'Toontown Station', 2.3, -64.2),
    station(...RAILROAD, 'Tomorrowland Station', 27.5, -29.8),
    // The map already names its other station, where its wait is posted.
    station(...MONORAIL, 'Downtown Disney Station', -51.6, -3.7),
];

// Where to go for a ride that has stations and no place of its own on the map.
export const stationOf = (ride: string): string | undefined =>
    AREAS.find((area) => area.ride === ride && area.label === RAILROAD[0])?.name;

export function areaView(name: string | undefined, lifted = false): Orbit | undefined {
    const area = AREAS.find((each) => each.name === name);
    if (!area) return undefined;
    const [x, , z] = area.at;
    const turn = area.turn ?? 0.2;
    const short = lifted ? LIFT : 0;
    return {
        x: x + Math.sin(turn) * short,
        y: 1,
        z: z + Math.cos(turn) * short,
        distance: area.distance,
        turn,
        tilt: area.tilt ?? 0.6,
    };
}
