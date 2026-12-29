import type { OldAreaKind, OldPark, OldWayKind } from '../page/1955/old-park';
import type { Flat } from '../page/map/types';

// Placed by eye, to within a few metres, where OpenHistoricalMap has nothing.
// Positions follow aerial photographs of 1955, and nothing here was copied from them.

export const CASEY: Flat = [
    -5.2, -54.6, -3.6, -55.7, 0, -55.9, 4, -55.8, 6.2, -54.7, 7.3, -52.7, 6.5, -50.9, 4.1, -50.5,
    3.1, -51.8, 1, -52.6, -1.6, -52.3, -3.2, -51.1, -5, -51.6, -5.6, -53.2,
];
export const CANAL: Flat = [
    -4.3, -53, -2.7, -54.4, 0.6, -54.7, 4, -54.8, 5.7, -53.6, 6.1, -52, 5, -51.4, 4.1, -52.2, 2.6,
    -53.5, 0, -53.5, -1.8, -53.2, -3.2, -52.3,
];
export const CANAL_WIDTH = 0.5;
export const LAGOON: Flat = [
    15.2, -43.5, 18, -45, 22, -46, 24.6, -47, 25.6, -46, 25.6, -44.4, 24.2, -42.8, 22, -41.9, 21,
    -39.9, 18.5, -39.8, 16, -42,
];
export const LAGOON_ISLAND: Flat = [18.6, -42.4, 19.6, -42.6, 19.8, -41.8, 18.9, -41.6];
// The pond that the pirate ship stood in, on its own until rocks were built round it in 1960.
export const POND: Flat = [0.5, -50.6, 1, -51.3, 2.4, -51.2, 3, -50.4, 2.4, -49.6, 1.1, -49.7];
export const AUTOPIA: Flat = [
    23.2, -37.4, 22, -38.6, 22.3, -40.3, 23.8, -41.2, 25.2, -41.4, 26.5, -43.2, 27, -45.2, 26.7,
    -47.2, 26, -48.7, 26.4, -50.1, 27.8, -50.7, 28.9, -49.5, 28.5, -47.2, 28.9, -44.6, 28.3, -42.3,
    27, -41.3, 26.5, -40.4, 27.4, -39.7, 28.8, -39.4, 28.8, -38.1, 27.2, -37.5, 25, -38,
];

type Way = readonly [OldWayKind, width: number, line: Flat];
export const WAYS: readonly Way[] = [
    // The stagecoaches' and wagons' road, and the mules' trails, through the bare desert.
    [
        'dirt',
        0.75,
        [
            -8.5, -38.6, -11, -37.6, -13.6, -37.8, -14.4, -40.2, -16.5, -41.6, -19.4, -41.9, -21.6,
            -43, -22.2, -44.4, -21.4, -45.6, -19, -46.6, -15.2, -48.4, -12, -48.6, -9.4, -47.4,
            -7.8, -45.2, -7.4, -42.6, -8.4, -40.4, -8.5, -38.6,
        ],
    ],
    ['dirt', 0.34, [-13.4, -39.6, -16, -42.9, -14.4, -45.2, -11, -44.4, -9.6, -42, -11.4, -39.8]],
    [
        'dirt',
        0.34,
        [
            -11, -44.4, -12.4, -47, -16, -46.6, -18.6, -44.4, -17.4, -50.2, -13.6, -51.6, -10.6,
            -49.6,
        ],
    ],
    // The service road east of Fantasyland and the track across the empty ground beyond it.
    ['dirt', 0.6, [7, -56.2, 8.7, -53.5, 8.5, -50.2]],
    [
        'dirt',
        0.5,
        [
            8.7, -54, 14, -55.4, 18, -54, 21.4, -52.8, 21, -48.4, 17.5, -46.6, 14.4, -45.2, 13.2,
            -40.2,
        ],
    ],
    ['paved', 0.8, [8.2, -50.4, 9.6, -46.2, 9, -42.4, 7.9, -39.6]],
    ['paved', 1, [20.5, -36.4, 22.3, -36.4, 25.4, -36]],
    ['paved', 0.7, [17.3, -38.4, 17.6, -40.2, 16.2, -41.6]],
    ['paved', 0.8, [-13.2, -32.9, -15, -34.6, -15.2, -37]],
    ['paved', 0.7, [-17.8, -26.6, -19.2, -24.4, -19.4, -21.8]],
    // Through both tunnels under the railroad.
    ['paved', 0.8, [-2.6, -7, -2.6, -10.6, -1.6, -11.8]],
    ['paved', 0.8, [3.4, -7, 3.4, -10.6, 2.6, -11.8]],
    // The service road from the yard, round behind Tomorrowland's halls.
    [
        'drive',
        0.55,
        [
            4.2, -16.6, 4.4, -21.6, 6.4, -23.8, 9.6, -25.2, 14, -26.1, 18, -27.2, 21.4, -28, 24.4,
            -28.9,
        ],
    ],
    ['drive', 0.8, [-46.7, -16.4, -48.4, -16.4]],
    ['drive', 0.8, [19.5, -8.8, 24, -11.5, 32, -11.5, 34, -11.5]],
    ['drive', 0.9, [18.8, 11.4, 34, 11.4]],
    ['drive', 0.9, [-48.4, 11.4, -20, 11.4]],
];

type Area = readonly [OldAreaKind, Flat];
export const AREAS: readonly Area[] = [
    // The bare ground of Frontierland, which had been planted for less than half a year.
    [
        'dirt',
        [
            -6.6, -36.4, -15.2, -36.8, -17, -39.4, -22.6, -41, -24, -43.6, -23.6, -46, -20.8, -47.8,
            -20, -52.6, -17, -55.4, -9, -55.6, -6.6, -54, -6.4, -41,
        ],
    ],
    [
        'scrub',
        [8.8, -55.6, 21.6, -56, 25.6, -54.4, 25.4, -47.8, 15.4, -44.2, 14, -40.6, 8.8, -40.4],
    ],
    ['jungle', [-17, -26, -5.2, -26.6, -4.4, -19, -5.2, -12.4, -9, -10.8, -16.4, -13, -18.4, -20]],
    ['lawn', [21.6, -51.4, 29.8, -52, 30.2, -36.8, 21.6, -36.8, 21.2, -40]],
    ['soil', [-6, -56.3, 6.8, -56.4, 7.8, -52, 6.8, -50.2, 3.4, -50, -3, -50.6, -6.2, -51.4]],
    // Fantasyland's courtyard, and the terrace round Dumbo.
    ['paved', [-1.6, -43, 1.6, -43, 2.9, -46.4, 3.4, -49.6, -4.9, -51, -5.2, -48.3, -2.6, -47.2]],
    ['paved', [6.4, -38.8, 8.6, -39, 9.6, -43, 8.4, -46.4, 5.6, -47.6, 6.6, -44.2, 5.9, -41.6]],
    // The terraces of the Plaza Pavilion and the Red Wagon Inn.
    ['rose', [-1.6, -27.4, -4.6, -28.6, -4.4, -30.2, -3, -31.2, -1.6, -30.6]],
    ['rose', [2.2, -27, 4.2, -27.8, 5, -30.4, 4, -31.2, 2.4, -30.4]],
    // The plaza at the way into Tomorrowland, and the ground between its halls.
    [
        'paved',
        [
            5.4, -34.4, 7.6, -35.2, 9.6, -33.8, 14, -34.6, 17, -36.4, 21.4, -36.6, 22.4, -33.6, 19,
            -31.8, 18.4, -29.6, 16.6, -30, 14, -31.8, 9.4, -32.6, 7.6, -31, 5.4, -32.2,
        ],
    ],
    [
        'paved',
        [
            -7, -34, -8.6, -34.8, -12.6, -35.6, -15.4, -36.4, -15.2, -33.4, -14.4, -31, -12.6,
            -31.2, -12.4, -33, -8, -33.5,
        ],
    ],
    // Town Square and Main Street's pavements, and the forecourt between the gates and the cars.
    ['rose', [-3.4, -15.9, 4, -15.9, 4, -11.2, -3.4, -11.2]],
    ['rose', [-0.5, -30.4, 1.3, -30.4, 1.3, -15.5, -0.5, -15.5]],
    ['asphalt', [-9.4, -7.6, 9.8, -7.6, 8.4, -4.2, 4, -2.8, -3.6, -2.6, -8, -4]],
    ['soil', [-34.4, -37.4, -36.4, -37.6, -36.6, -39.8, -33.6, -39.4]],
    ['gravel', [-46.4, -58.4, -36.6, -58.4, -35.8, -47, -36.4, -20, -36, -11, -46.4, -17]],
    ['gravel', [-34.6, -10.2, -20.4, -10.8, -18.6, -9.6, -10.4, -4.8, -10.6, -8.8, -34, -10.4]],
    ['gravel', [20.5, -29, 31.2, -29, 31.2, -17, 26, -12.4, 20.4, -11.4, 14.6, -16.4, 17.6, -22]],
    ['lawn', [-5.4, -31, -7.2, -29.8, -6.6, -27.4, -4.6, -28.4]],
    // The dusty yard behind Main Street, with its workshops and stores.
    [
        'gravel',
        [
            3.2, -25, 3.3, -15.8, 8.6, -15.6, 8.8, -10.9, 11.6, -11.8, 14.6, -13.6, 17, -16, 18.4,
            -19, 18, -23.4, 14, -25, 9.4, -24.4, 6.6, -23.2,
        ],
    ],
    // What the parking lot was laid on, and the earth not yet paved around it.
    ['gravel', [-46.4, 10.4, -19.8, 10.4, -19.6, 23.4, -46.4, 23.6]],
    ['gravel', [18.6, -10.4, 32.4, -10.4, 32.4, 23.4, 18.6, 23.4]],
    // The strips that ran down to Katella Avenue, one still ploughed and one graded.
    ['soil', [-7.2, 23.8, 0.1, 23.8, 0.1, 58.4, -7.2, 58.4]],
    ['gravel', [0.9, 23.8, 13.8, 23.8, 13.8, 58.4, 0.9, 58.4]],
    ['lawn', [-66.4, -15.6, -51.4, -15.6, -51.4, 19.6, -66.4, 19.6]],
    // The apron on which cars waited to pay for parking.
    [
        'asphalt',
        [23, 11, 24.4, 10, 26.8, 10, 28.4, 11, 28.4, 11.8, 26.8, 13.5, 24.4, 13.5, 23, 11.8],
    ],
];

// Lots that OpenHistoricalMap leaves out.
export const LOTS: readonly Flat[] = [
    [-19.4, 12.7, -0.6, 12.7, -0.6, 21.6, -19.4, 21.6],
    [1.3, 12.7, 18.2, 12.7, 18.2, 21.6, 1.3, 21.6],
];
export const EARTH_LOTS: readonly Flat[] = [
    [19.6, -9.6, 31.2, -9.6, 31.2, 9.6, 19.6, 9.6],
    [-44, 12.7, -20.8, 12.7, -20.8, 21.6, -44, 21.6],
];

export const SPOTS = {
    station: [0.4, -9],
    'main-street': [0.4, -17],
    hub: [0.1, -33.3],
    castle: [0.4, -41],
    fantasyland: [0.2, -46.6],
    carrousel: [0.2, -44.9],
    'tea-party': [0.35, -48],
    dumbo: [-3.5, -49.6],
    'pirate-ship': [1.7, -50.45],
    'peter-pan': [2.2, -43.6],
    'mr-toad': [4, -46.4],
    'snow-white': [-1.8, -43.4],
    'club-theater': [-3.6, -46.2],
    'casey-jr': [5.6, -51.2],
    'canal-boats': [0.4, -54],
    circus: [12.4, -48.4],
    tomorrowland: [14.6, -33.2],
    clock: [7.6, -33.3],
    moonliner: [19.7, -32.9],
    'rocket-to-the-moon': [21, -30.9],
    'flight-circle': [17.95, -35],
    circarama: [8.9, -35.2],
    'hall-of-chemistry': [9.4, -30.8],
    'red-wagon-inn': [6.1, -27.8],
    autopia: [23.6, -37.1],
    'phantom-boats': [20.8, -43.6],
    frontierland: [-17, -37.4],
    'golden-horseshoe': [-9.1, -32.3],
    'mark-twain': [-15.7, -35.2],
    'keel-boats': [-24.6, -30],
    stagecoach: [-11.6, -38.2],
    'mule-pack': [-15.6, -44.2],
    'indian-village': [-17.2, -25.2],
    'frontierland-station': [-24.6, -20.4],
    adventureland: [-11, -24],
    'jungle-cruise': [-8.6, -26],
    hotel: [-55.6, 1],
    'parking-lot': [0, 4],
} as const satisfies OldPark['spots'];
