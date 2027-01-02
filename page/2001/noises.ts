import type { Noise } from '../noises';
import { MALIBOOMER } from './solid';

const SCREAMIN = [-25, 48.5] as const;
const MATTERHORN = [9.8, -44.5] as const;
const SPLASH = [-32, -33] as const;
const GRIZZLY = [-14.5, 18.5] as const;

// All by place instead of by ride, because nobody kept which rides were running when.
export const NOISES_2001: readonly Noise[] = [
    { recording: 'coaster', at: SCREAMIN, reach: 16, loudness: 1, every: [9, 22] },
    { recording: 'screams', at: SCREAMIN, reach: 16, loudness: 0.8, every: [10, 24] },
    {
        ...{ recording: 'screams', at: [MALIBOOMER.x, MALIBOOMER.z], reach: 10 },
        ...{ loudness: 0.9, every: [16, 32] },
    },
    // Mulholland Madness, Big Thunder and Gadget's Go Coaster
    { recording: 'coaster', at: [-37.8, 30.3], reach: 9, loudness: 0.6, every: [12, 26] },
    { recording: 'coaster', at: [-12.5, -40], reach: 12, loudness: 0.8, every: [14, 30] },
    { recording: 'coaster', at: [-2.8, -67.1], reach: 7, loudness: 0.4, every: [20, 40] },
    { recording: 'coaster', at: MATTERHORN, reach: 11, loudness: 0.7, every: [14, 30] },
    { recording: 'screams', at: MATTERHORN, reach: 10, loudness: 0.5, every: [16, 34] },
    { recording: 'screams', at: SPLASH, reach: 10, loudness: 0.7, every: [18, 36] },
    { recording: 'water', at: SPLASH, reach: 9, loudness: 0.5 },
    { recording: 'screams', at: GRIZZLY, reach: 10, loudness: 0.5, every: [20, 40] },
    { recording: 'water', at: GRIZZLY, reach: 11, loudness: 0.6 },
    // The fountain of the sun
    { recording: 'water', at: [0.2, 18.6], reach: 6, loudness: 0.5 },
    { recording: 'jungle', at: [-9, -27], reach: 10, loudness: 0.7 },
    { recording: 'seaside', at: [-24, 44], reach: 14, loudness: 0.5 },
    { recording: 'hooves', at: [-0.5, -17], reach: 8, loudness: 0.5, every: [15, 40] },
    // The stations of the railroad
    ...(
        [
            [0, -9],
            [-26.8, -23],
            [2.3, -64.2],
            [27.5, -29.8],
        ] as const
    ).map((at): Noise => ({
        recording: 'whistle',
        at,
        reach: 12,
        loudness: 0.5,
        every: [60, 150],
    })),
];
