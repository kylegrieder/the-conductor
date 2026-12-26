export interface Clip {
    readonly area: string;
    // Where its window stands on the map, and how high when something tall is in the way.
    readonly at: readonly [x: number, z: number, y?: number];
    // The YouTube video, and the second at which it reaches this area.
    readonly id: string;
    readonly start: number;
    readonly channel: string;
}

export const CLIPS: readonly Clip[] = [
    {
        area: 'Main Street, U.S.A.',
        at: [0, -17],
        id: 'OURFj4x_39U',
        start: 90,
        channel: 'DocumentDisney',
    },
    {
        area: 'Sleeping Beauty Castle',
        at: [-1, -38.5, 4.5],
        id: 'X3XqETXYv9k',
        start: 316,
        channel: 'DocumentDisney',
    },
    {
        area: 'Fantasyland',
        at: [1.5, -45.5],
        id: 'OURFj4x_39U',
        start: 3455,
        channel: 'DocumentDisney',
    },
    {
        area: "it's a small world",
        at: [9.5, -56, 3],
        id: '9MCkmrjf-_U',
        start: 38,
        channel: '4-LeggyKaiYT | Ac-Xp5656',
    },
    {
        area: 'Matterhorn',
        at: [10.7, -44.1, 6],
        id: 'X3XqETXYv9k',
        start: 2380,
        channel: 'DocumentDisney',
    },
    {
        area: 'Tomorrowland',
        at: [12, -32.5],
        id: 'OURFj4x_39U',
        start: 4231,
        channel: 'DocumentDisney',
    },
    { area: 'Autopia', at: [22, -45], id: 'lZUqQY3LsQ0', start: 42, channel: 'Park Walk Thru' },
    {
        area: 'Adventureland',
        at: [-9, -28.5],
        id: 'OURFj4x_39U',
        start: 356,
        channel: 'DocumentDisney',
    },
    {
        area: 'New Orleans Square',
        at: [-19, -28],
        id: 'OURFj4x_39U',
        start: 1031,
        channel: 'DocumentDisney',
    },
    {
        area: 'Rivers of America',
        at: [-15, -36],
        id: 'OURFj4x_39U',
        start: 2700,
        channel: 'DocumentDisney',
    },
    {
        area: 'Bayou Country',
        at: [-33, -33],
        id: 'OURFj4x_39U',
        start: 1362,
        channel: 'DocumentDisney',
    },
    {
        area: "Star Wars: Galaxy's Edge",
        at: [-25, -57, 2.5],
        id: 'OURFj4x_39U',
        start: 1865,
        channel: 'DocumentDisney',
    },
    {
        area: "Mickey's Toontown",
        at: [3, -69],
        id: 'OURFj4x_39U',
        start: 3805,
        channel: 'DocumentDisney',
    },
    {
        area: 'Buena Vista Street',
        at: [0, 9],
        id: 'a2fzF3guEzI',
        start: 20,
        channel: 'DocumentDisney',
    },
    {
        area: 'Hollywood Land',
        at: [13, 14],
        id: 'a2fzF3guEzI',
        start: 2230,
        channel: 'DocumentDisney',
    },
    {
        area: 'Avengers Campus',
        at: [10, 24],
        id: 'a2fzF3guEzI',
        start: 2385,
        channel: 'DocumentDisney',
    },
    { area: 'Cars Land', at: [3, 36], id: 'a2fzF3guEzI', start: 476, channel: 'DocumentDisney' },
    {
        area: 'Pixar Pier',
        at: [-22, 48],
        id: 'a2fzF3guEzI',
        start: 1145,
        channel: 'DocumentDisney',
    },
    {
        area: 'Paradise Gardens Park',
        at: [-27, 34],
        id: 'a2fzF3guEzI',
        start: 1523,
        channel: 'DocumentDisney',
    },
    {
        area: 'San Fransokyo Square',
        at: [-10, 34],
        id: 'a2fzF3guEzI',
        start: 989,
        channel: 'DocumentDisney',
    },
    {
        area: 'Grizzly Peak',
        at: [-13, 20, 4],
        id: 'a2fzF3guEzI',
        start: 1825,
        channel: 'DocumentDisney',
    },
    { area: 'Downtown Disney', at: [-30, 3], id: 'gMqpaOsMwuE', start: 350, channel: 'LMG Vids' },
    { area: 'Esplanade', at: [0, 1], id: 'a2fzF3guEzI', start: 0, channel: 'DocumentDisney' },
    {
        area: 'Disneyland Hotel',
        at: [-70, 8, 6.6],
        id: 'QtsbGFy0Kbk',
        start: 7095,
        channel: 'DocumentDisney',
    },
    {
        area: 'Pixar Place Hotel',
        at: [-51, 31.7, 7.6],
        id: 'fw-mor-Ytqg',
        start: 33,
        channel: 'DocumentDisney',
    },
    {
        area: 'Parking trams',
        at: [-58, -46, 4.5],
        id: '4BBlkqV68ao',
        start: 27,
        channel: 'Stepping into Magic',
    },
];
