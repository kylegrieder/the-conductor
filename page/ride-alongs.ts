import type { AppState } from './store';

interface RideAlong {
    readonly name: string;
    // The ride whose card offers it.
    readonly ride: string;
}

export const RIDE_ALONGS = {
    incredicoaster: { name: 'Incredicoaster', ride: '5d07a2b1-49ca-4de7-9d32-6d08edf69b08' },
    racers: { name: 'Radiator Springs Racers', ride: 'c60c768b-3461-465c-8f4f-b44b087506fc' },
    thunder: { name: 'Big Thunder Mountain', ride: '0de1413a-73ee-46cf-af2e-c491cc7c7d3b' },
    sky: { name: 'Goofy’s Sky School', ride: 'f44a5072-3cda-4c7c-8574-33ad09d16cca' },
    gadget: { name: 'Gadgetcoaster', ride: '59647168-d239-4161-8b24-92eb128e96fb' },
    monorail: { name: 'Disneyland Monorail', ride: '56d0bd6d-5106-4420-8f60-0005475c04c3' },
    railroad: { name: 'Disneyland Railroad', ride: 'e2d460e9-2bef-4613-b126-092ab7cb37e5' },
} as const satisfies Record<string, RideAlong>;
export type RideAlongKey = keyof typeof RIDE_ALONGS;

export const isRideAlong = (key: string): key is RideAlongKey => Object.hasOwn(RIDE_ALONGS, key);

export const rideAlongs = (): readonly (readonly [RideAlongKey, RideAlong])[] =>
    Object.entries(RIDE_ALONGS).flatMap(([key, along]) => (isRideAlong(key) ? [[key, along]] : []));

export const rideAlongOf = (ride: string | undefined): RideAlongKey | undefined =>
    rideAlongs().find(([, along]) => ride !== undefined && along.ride === ride)?.[0];

// Showing the controls again is what ends a ride, however that came about.
export const aboard = ({
    bare,
    riding,
}: Pick<AppState, 'bare' | 'riding'>): RideAlongKey | undefined => (bare ? riding : undefined);
