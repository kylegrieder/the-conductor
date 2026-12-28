import { lookLabel, parkNow } from '../shared/park-now';
import { clockAt, isWait } from '../shared/ride-rows';
import type { Ride } from '../shared/rides';
import type { HotelFacts } from './hotel-facts';
import type { RideFacts } from './ride-facts';
import type { AppState } from './store';

export interface RideLink {
    readonly label: string;
    readonly href: string;
}

export interface RideDetails {
    readonly rows: readonly (readonly [label: string, value: string])[];
    readonly links: readonly RideLink[];
}

const CM_PER_INCH = 2.54;

// The page's own encoder leaves apostrophes alone, but Wikipedia's links escape them.
const article = (title: string) =>
    encodeURIComponent(title.replaceAll(' ', '_')).replaceAll("'", '%27');

function waitRow({ snapshot, now, at }: AppState, id: string): [string, string] {
    const look = parkNow(snapshot, now, at).rides.find((ride) => ride.id === id);
    const label = at === undefined ? 'Wait now' : `Wait at ${clockAt(at)}`;
    const words = look ? lookLabel(look) : '';
    return [label, words ? words.charAt(0).toUpperCase() + words.slice(1) : 'No data'];
}

function longestRow({ snapshot }: AppState, id: string): [string, string][] {
    const series = snapshot?.rides.find((ride) => ride.id === id)?.series ?? [];
    const waits = series.filter(isWait);
    return waits.length ? [['Longest in 24 hours', `${Math.max(...waits)} min`]] : [];
}

function heightRow(inches: number | null | undefined): [string, string][] {
    if (inches === undefined) return [];
    const words =
        inches === null ? 'None' : `${inches} in (${Math.round(inches * CM_PER_INCH)} cm)`;
    return [['Minimum height', words]];
}

function linksFor(
    {
        wikipedia,
        wikipediaIsBroader,
        youtube,
    }: Pick<RideFacts, 'wikipedia' | 'wikipediaIsBroader' | 'youtube'>,
    hasPlayer: boolean,
): RideLink[] {
    const video = !hasPlayer &&
        youtube && {
            label: `Watch a video by ${youtube.channel}`,
            href: `https://www.youtube.com/watch?v=${youtube.id}`,
        };
    const reading = wikipedia && {
        label: wikipediaIsBroader ? `Read about ${wikipedia} on Wikipedia` : 'Read on Wikipedia',
        href: `https://en.wikipedia.org/wiki/${article(wikipedia)}`,
    };
    return [video, reading].filter((link) => typeof link === 'object');
}

export function hotelDetails(facts: HotelFacts, hasPlayer = false): RideDetails {
    const { style, rooms, opened, dining } = facts;
    return {
        rows: [
            ['Style', style],
            ['Rooms', rooms],
            ['Opened', String(opened)],
            ['Dining', dining.join(', ')],
        ],
        links: linksFor(facts, hasPlayer),
    };
}

export function rideDetails(
    state: AppState,
    { id, land }: Ride,
    facts: RideFacts | undefined,
    // The player has its own link to YouTube.
    hasPlayer = false,
): RideDetails {
    const opened: [string, string][] = facts?.opened ? [['Opened', String(facts.opened)]] : [];
    const stations = facts?.stations?.join('; ');
    const kind: [string, string][] = facts ? [['Kind of ride', facts.kind]] : [];
    return {
        rows: [
            waitRow(state, id),
            ...longestRow(state, id),
            ...kind,
            ...opened,
            ...heightRow(facts?.minHeightInches),
            stations ? ['Stations', stations] : ['Land', land],
        ],
        links: facts ? linksFor(facts, hasPlayer) : [],
    };
}
