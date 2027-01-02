import type { Park } from '../shared/contract';
import { RIDES } from '../shared/rides';
import type { AppState } from './store';

const NAMES = {
    incredicoaster: 'Incredicoaster',
    racers: 'Radiator Springs Racers',
    thunder: 'Big Thunder Mountain',
    sky: "Goofy's Sky School",
    gadget: 'Gadgetcoaster',
    monorail: 'Disneyland Monorail',
    railroad: 'Disneyland Railroad',
    matterhorn: 'Matterhorn Bobsleds',
    casey: 'Casey Jr. Circus Train',
    autopia: 'Autopia',
    twain: 'Mark Twain Riverboat',
    canoes: 'Canoes',
    raft: 'Tom Sawyer Island',
    jungle: 'Jungle Cruise',
    storybook: 'Storybook Land Canal Boats',
    grizzly: 'Grizzly River Run',
    carrousel: 'King Arthur Carrousel',
    dumbo: 'Dumbo the Flying Elephant',
    tea: 'Mad Tea Party',
    astro: 'Astro Orbitor',
    wheel: 'Pixar Pal-A-Round',
    swings: 'Silly Symphony Swings',
    zephyr: 'Golden Zephyr',
    jellyfish: "Jumpin' Jellyfish",
    whirlwind: 'Inside Out',
    critters: "Jessie's Critter Carousel",
    mater: "Mater's Jingle Jamboree",
    luigi: "Luigi's Joy to the Whirl",
} as const;
export type RideAlongKey = keyof typeof NAMES;

interface RideAlong {
    readonly name: string;
    readonly park: Park;
    // The ride whose card offers it.
    readonly ride: string;
}

const isKey = (key: string): key is RideAlongKey => Object.hasOwn(NAMES, key);
const ALL = Object.entries(NAMES).flatMap(([key, name]): (readonly [RideAlongKey, RideAlong])[] => {
    const ride = RIDES.find((each) => each.name === name);
    return ride && isKey(key) ? [[key, { name, park: ride.park, ride: ride.id }]] : [];
});

export const isRideAlong = isKey;
export const rideAlongs = () => ALL;
export const rideOf = (key: RideAlongKey | undefined): string | undefined =>
    ALL.find(([each]) => each === key)?.[1].ride;
export const rideAlongOf = (ride: string | undefined): RideAlongKey | undefined =>
    ALL.find(([, along]) => ride !== undefined && along.ride === ride)?.[0];

// Showing the controls again is what ends a ride, however that came about.
export const aboard = ({
    bare,
    riding,
}: Pick<AppState, 'bare' | 'riding'>): RideAlongKey | undefined => (bare ? riding : undefined);
