export type Recording =
    'crowd' | 'coaster' | 'screams' | 'water' | 'jungle' | 'seaside' | 'hooves' | 'whistle';

export interface Noise {
    readonly recording: Recording;
    // The ride that makes it, and only while it runs, or else where on the map it comes from.
    readonly ride?: string;
    readonly at?: readonly [x: number, z: number];
    readonly reach: number;
    readonly loudness: number;
    // The fewest and the most seconds between one and the next, where it is not always there.
    readonly every?: readonly [number, number];
}

export const NOISES: readonly Noise[] = [
    // Big Thunder Mountain
    {
        recording: 'coaster',
        ride: '0de1413a-73ee-46cf-af2e-c491cc7c7d3b',
        reach: 12,
        loudness: 0.8,
        every: [14, 30],
    },
    // Matterhorn
    {
        recording: 'coaster',
        ride: 'faaa8be9-cc1e-4535-ac20-04a535654bd0',
        reach: 11,
        loudness: 0.7,
        every: [14, 30],
    },
    // Incredicoaster
    {
        recording: 'coaster',
        ride: '5d07a2b1-49ca-4de7-9d32-6d08edf69b08',
        reach: 16,
        loudness: 1,
        every: [9, 22],
    },
    // Goofy's Sky School
    {
        recording: 'coaster',
        ride: 'f44a5072-3cda-4c7c-8574-33ad09d16cca',
        reach: 9,
        loudness: 0.6,
        every: [12, 26],
    },
    // Gadgetcoaster
    {
        recording: 'coaster',
        ride: '59647168-d239-4161-8b24-92eb128e96fb',
        reach: 7,
        loudness: 0.4,
        every: [20, 40],
    },
    // Incredicoaster
    {
        recording: 'screams',
        ride: '5d07a2b1-49ca-4de7-9d32-6d08edf69b08',
        reach: 16,
        loudness: 0.8,
        every: [10, 24],
    },
    // Guardians of the Galaxy
    {
        recording: 'screams',
        ride: 'b7678dab-5544-48d5-8fdc-c1a0127cfbcd',
        reach: 11,
        loudness: 1,
        every: [14, 30],
    },
    // Matterhorn
    {
        recording: 'screams',
        ride: 'faaa8be9-cc1e-4535-ac20-04a535654bd0',
        reach: 10,
        loudness: 0.5,
        every: [16, 34],
    },
    // Tiana's Bayou
    {
        recording: 'screams',
        ride: 'a9076acd-7630-4bad-a8da-e6bd689ddcac',
        reach: 10,
        loudness: 0.7,
        every: [18, 36],
    },
    // Grizzly River Run
    {
        recording: 'screams',
        ride: 'b1d285a7-2444-4a7c-b7bb-d2d4d6428a85',
        reach: 10,
        loudness: 0.5,
        every: [20, 40],
    },
    // Tiana's Bayou
    { recording: 'water', ride: 'a9076acd-7630-4bad-a8da-e6bd689ddcac', reach: 9, loudness: 0.5 },
    // Grizzly River Run
    { recording: 'water', ride: 'b1d285a7-2444-4a7c-b7bb-d2d4d6428a85', reach: 11, loudness: 0.6 },
    // Jungle Cruise
    { recording: 'jungle', ride: '1b83fda8-d60e-48e4-9a3d-90ddcbcd1001', reach: 10, loudness: 0.7 },
    // The promenade at Pixar Pier
    { recording: 'seaside', at: [-24, 44], reach: 14, loudness: 0.5 },
    // The horse on Main Street
    { recording: 'hooves', at: [-0.5, -17], reach: 8, loudness: 0.5, every: [15, 40] },
    // The stations of the railroad
    { recording: 'whistle', at: [0, -9], reach: 14, loudness: 0.5, every: [60, 150] },
    { recording: 'whistle', at: [-26.8, -23], reach: 12, loudness: 0.5, every: [60, 150] },
    { recording: 'whistle', at: [2.3, -64.2], reach: 12, loudness: 0.5, every: [60, 150] },
    { recording: 'whistle', at: [27.5, -29.8], reach: 12, loudness: 0.5, every: [60, 150] },
];
