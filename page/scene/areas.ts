import type { Park } from '../../shared/contract';
import type { Orbit } from './camera';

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
}

const land = (name: string, x: number, z: number, y = 3, distance = 32): AreaName => ({
    name,
    tiers: ['lands'],
    at: [x, y, z],
    distance,
});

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
        name: 'Downtown Disney',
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
];

export function areaView(name: string | undefined): Orbit | undefined {
    const area = AREAS.find((each) => each.name === name);
    if (!area) return undefined;
    const [x, , z] = area.at;
    return { x, y: 1, z, distance: area.distance, turn: 0.2, tilt: 0.6 };
}
