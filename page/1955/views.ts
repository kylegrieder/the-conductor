import { LIFT, type Orbit } from '../scene/camera';
import { LANDS } from './facts';
import type { OldPark } from './old-park';

// The park alone, from over its lots, with the groves all round.
export const WHOLE_PARK: Orbit = { x: -1, y: 0, z: -27, distance: 98, turn: 0.18, tilt: 0.64 };

const LAND_IDS: ReadonlySet<string> = new Set(LANDS.map(({ id }) => id));
// These lie outside the gates, so they are named together with the lands.
const OUTSIDE: ReadonlySet<string> = new Set(['hotel', 'parking-lot']);
// Closer than this the attractions are named, and further away only the lands.
const NEAR = 62;
const SLACK = 4;

export type Tier = 'lands' | 'attractions';
export const tierOf = (id: string): Tier =>
    LAND_IDS.has(id) || OUTSIDE.has(id) ? 'lands' : 'attractions';
export const tierAt = (distance: number, before: Tier): Tier =>
    distance > NEAR + (before === 'lands' ? -SLACK : SLACK) ? 'lands' : 'attractions';

// Where the camera stands for each place, if not at the usual distance and to the south of it.
const LOOKS: Readonly<Record<string, Partial<Orbit>>> = {
    'main-street': { z: -21, distance: 30, turn: 0.35, tilt: 0.5 },
    adventureland: { x: -10, z: -21, distance: 40, turn: -0.3, tilt: 0.62 },
    frontierland: { x: -15, z: -39, distance: 50, turn: 0.55, tilt: 0.56 },
    fantasyland: { z: -48, distance: 42, turn: 0.12, tilt: 0.6 },
    tomorrowland: { x: 15.5, z: -35, distance: 40, turn: -0.5, tilt: 0.5 },
    'parking-lot': { distance: 70, turn: 0.1, tilt: 0.6 },
    hotel: { distance: 46, turn: 0.5, tilt: 0.55 },
    station: { turn: 0.15, distance: 22, tilt: 0.36 },
    castle: { z: -40, distance: 22, tilt: 0.3, turn: 0.08 },
    moonliner: { turn: -0.5, distance: 22, tilt: 0.28 },
    'rocket-to-the-moon': { turn: -0.7 },
    carrousel: { turn: 2.7, tilt: 0.6, distance: 20 },
    'tea-party': { turn: 0.9, tilt: 0.6 },
    clock: { turn: -0.6, distance: 17, tilt: 0.4 },
    'flight-circle': { turn: -0.7, distance: 19, tilt: 0.55 },
    circarama: { turn: -0.6 },
    'pirate-ship': { turn: 0.5, distance: 20, tilt: 0.42 },
    'mark-twain': { turn: 0.9 },
    'frontierland-station': { turn: 1.2 },
    'snow-white': { turn: 1, tilt: 0.7 },
    'club-theater': { turn: 1, tilt: 0.7 },
    'peter-pan': { turn: -0.9, tilt: 0.7 },
    'mr-toad': { turn: -0.9, tilt: 0.7 },
    'golden-horseshoe': { turn: 2.7 },
};
const USUAL = { y: 0.6, distance: 25, turn: 0.2, tilt: 0.52 } as const;

// Aims short of the place when a card covers the lower part of a small screen.
export function viewOf(id: string, park: OldPark, lifted: boolean): Orbit {
    const [x, z] = park.spots[id] ?? [0, 0];
    const view: Orbit = { ...USUAL, x, z, ...LOOKS[id] };
    const short = lifted ? (LIFT * view.distance) / 42 : 0;
    return {
        ...view,
        x: view.x + Math.sin(view.turn) * short,
        z: view.z + Math.cos(view.turn) * short,
    };
}

// How high above the ground each name floats, over whatever stands there.
const TOPS: Readonly<Record<string, number>> = {
    ...{ castle: 3, moonliner: 4.3, clock: 1.8, circus: 2.2, station: 1.9, carrousel: 2.4 },
    'pirate-ship': 2.4,
    ...{ 'rocket-to-the-moon': 1.8, 'golden-horseshoe': 1.6, 'mark-twain': 1.6 },
};
export const topOf = (id: string): number => TOPS[id] ?? (tierOf(id) === 'lands' ? 2 : 1.2);
