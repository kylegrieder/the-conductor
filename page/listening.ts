import type { Park } from '../shared/contract';
import type { ParkNow } from '../shared/park-now';
import type { Playlist } from './band';
import { NOISES, type Noise, type Recording } from './noises';
import { AREAS, DOWNTOWN } from './scene/areas';
import { earshot } from './volume';

// What the camera looks at, from how far away and from which side.
export interface Ear {
    readonly x: number;
    readonly z: number;
    readonly distance: number;
    readonly turn: number;
}

export interface Heard {
    readonly key: string;
    readonly recording: Recording;
    readonly loudness: number;
    // From -1 on the left to 1 on the right.
    readonly pan: number;
    readonly every?: readonly [number, number];
}

type Busyness = Pick<ParkNow, 'crowds' | 'downtown' | 'openShare'> & {
    readonly rides: readonly { readonly id: string; readonly kind: string }[];
};

export interface RideSpot {
    readonly id: string;
    readonly x: number;
    readonly z: number;
}

const LANDS = AREAS.filter(({ tiers, hasCard }) => tiers.includes('lands') && !hasCard);
// How much farther away than the nearest land another can be and still be heard.
const BLEND = 6;
// Where the lands begin to fade as the camera leaves them, and where they are gone.
const [LAND_EDGE, LAND_REACH] = [16, 22];
const [LANDS_FULL, LANDS_GONE] = [42, 72];
const [FARTHEST, NEAREST] = [60, 12];
// Its songs are the ones that the whole park shares.
const WHOLE_PARK = 'Main Street, U.S.A.';
const MOST_AT_ONCE = 5;
const FAINTEST = 0.02;
const EAR_WIDTH = 9;
const STILL = new Set(['down', 'closed', 'unknown', 'no-forecast']);

const portion = (value: number, none: number, all: number): number =>
    Math.min(Math.max((value - none) / (all - none), 0), 1);

interface Around {
    readonly name: string;
    readonly park: Park | undefined;
    readonly share: number;
}

// The lands around the camera and how much of what is heard belongs to each, adding up to 1 or less.
function landsAround(ear: Ear): readonly Around[] {
    const away = LANDS.map(({ name, at: [x, , z] }) => {
        const park: Park | undefined = name === DOWNTOWN ? undefined : z < 0 ? 'dl' : 'dca';
        return { name, park, distance: Math.hypot(x - ear.x, z - ear.z) };
    });
    const nearest = Math.min(...away.map(({ distance }) => distance));
    const presence = portion(nearest, LAND_REACH, LAND_EDGE);
    // Taking away the third land's share leaves two at most, and nothing jumps as it changes.
    const third = away.map(({ distance }) => distance).sort((a, b) => a - b)[2] ?? Infinity;
    const extra = portion(third, nearest + BLEND, nearest);
    const near = away
        .map((land) => ({
            ...land,
            share: portion(land.distance, nearest + BLEND, nearest) - extra,
        }))
        .filter(({ share }) => share > 0);
    const sum = near.reduce((total, { share }) => total + share, 0);
    return presence > 0
        ? near.map((land) => ({ ...land, share: (land.share / sum) * presence }))
        : [];
}

// Loudness goes by the square root, because two different tunes add up by their power.
export function musicAt(ear: Ear): readonly Playlist[] {
    const close = portion(ear.distance, LANDS_GONE, LANDS_FULL);
    const lands = landsAround(ear)
        .filter(({ name }) => name !== WHOLE_PARK)
        .map(({ name, share }) => ({ place: name, share: share * close }))
        .filter(({ share }) => share > 0);
    const rest = 1 - lands.reduce((sum, { share }) => sum + share, 0);
    const all = rest > 1e-6 ? [...lands, { place: undefined, share: rest }] : lands;
    const reaching = earshot(ear.distance);
    if (reaching === 0) return [];
    return all.map(({ place, share }) => ({ place, loudness: Math.sqrt(share) * reaching }));
}

const closeness = (distance: number): number => portion(distance, FARTHEST, NEAREST) ** 1.5;

const crowdAt = (ear: Ear, { crowds, downtown }: Busyness): number =>
    landsAround(ear).reduce(
        (sum, { park, share }) => sum + share * (park ? crowds[park] : downtown),
        0,
    );

function isMade({ ride }: Noise, now: Busyness): boolean {
    if (!ride) return now.openShare > 0;
    const look = now.rides.find(({ id }) => id === ride);
    return look !== undefined && !STILL.has(look.kind);
}

// The loudest few of the sounds around the camera.
export function noisesAt(
    ear: Ear,
    now: Busyness,
    rides: readonly RideSpot[],
    noises = NOISES,
): readonly Heard[] {
    const near = closeness(ear.distance);
    const crowd = { key: 'crowd', recording: 'crowd', pan: 0 } as const;
    const heard: Heard[] = [{ ...crowd, loudness: near * crowdAt(ear, now) }];
    noises.forEach((noise, index) => {
        const spot = rides.find(({ id }) => id === noise.ride);
        const [x, z] = noise.at ?? [spot?.x ?? Infinity, spot?.z ?? Infinity];
        const [east, south] = [x - ear.x, z - ear.z];
        const share = Math.max(1 - Math.hypot(east, south) / noise.reach, 0);
        if (share === 0 || !isMade(noise, now)) return;
        const right = east * Math.cos(ear.turn) - south * Math.sin(ear.turn);
        heard.push({
            key: `${noise.recording} ${index}`,
            recording: noise.recording,
            loudness: near * share * noise.loudness,
            pan: Math.min(Math.max(right / EAR_WIDTH, -1), 1),
            ...(noise.every && { every: noise.every }),
        });
    });
    return heard
        .filter(({ loudness }) => loudness > FAINTEST)
        .sort((a, b) => b.loudness - a.loudness)
        .slice(0, MOST_AT_ONCE);
}
