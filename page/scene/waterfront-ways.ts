import type { RaisedWay } from './raised-ways';

// The bridge from Paradise Gardens to the gateway of Pixar Pier.
export const PIER_BRIDGE: RaisedWay = {
    line: [
        [-16.87, 36.3],
        [-16.87, 43.35],
    ],
    width: 0.86,
    rise: 0.3,
    ramp: 1.2,
    indoors: true,
};

// The curved boardwalk beside the Incredicoaster, from the midway round the end of the bay.
export const BOARDWALK: RaisedWay = {
    line: [
        [-17.75, 48.47],
        [-16, 47.95],
        [-14.6, 47.4],
        [-13.78, 46.72],
        [-13.48, 45.95],
        [-13.5, 45.2],
        [-13.85, 44.6],
        [-14.45, 44.13],
        [-15.3, 43.85],
        [-16.1, 43.62],
        [-16.87, 43.35],
    ],
    width: 1.34,
    rise: 0.3,
    ramp: 1.2,
    indoors: true,
};

// The way over the Incredicoaster's track to the far side of its station.
export const STATION_BRIDGE: RaisedWay = {
    line: [
        [-15.1, 51.65],
        [-14.5, 51.47],
        [-13.45, 51.6],
        [-12.75, 51.75],
    ],
    width: 0.22,
    rise: 0.34,
    ramp: 0.5,
};

// The planked walk along Paradise Bay, below the terraces.
export const LAGOON_WALK: RaisedWay = {
    line: [
        [-28.2, 33.9],
        [-28.42, 34.9],
        [-28.4, 35.45],
        [-28, 36.05],
        [-26.8, 36.72],
        [-23.85, 37.68],
        [-23.2, 38.05],
        [-22.1, 38.22],
        [-21.2, 37.95],
        [-20.7, 37.55],
        [-19.3, 37.05],
        [-18.2, 36.68],
        [-17.6, 36.1],
    ],
    width: 0.34,
    rise: 0.1,
    ramp: 0.4,
};

// San Fransokyo's red bridge, and the wharf that leads on from it.
export const TORII_BRIDGE: RaisedWay = {
    line: [
        [-15.5, 34.92],
        [-12.45, 36.585],
    ],
    width: 0.62,
    rise: 0.16,
    ramp: 0.65,
};
export const WHARF: RaisedWay = {
    line: [
        [-12.2, 36.98],
        [-14.72, 38.4],
        [-14.44, 38.92],
    ],
    width: 0.46,
    rise: 0.1,
    ramp: 0.3,
};

// Mountain Road where it crosses Grizzly River Run, and the viewpoint that opens off it.
export const MOUNTAIN_ROAD: RaisedWay = {
    line: [
        [-17.3, 16.12],
        [-16.1, 16.42],
        [-14.95, 16.52],
        [-14.4, 16.8],
        [-14.1, 17.35],
        [-14.05, 18.45],
        [-13.25, 19.4],
    ],
    width: 0.44,
    rise: 0.28,
    ramp: 0.9,
};
export const VIEWPOINT: RaisedWay = {
    line: [
        [-14.6, 16.7],
        [-14.2, 16.1],
        [-14.95, 15.15],
        [-14.6, 14.85],
    ],
    width: 0.3,
    rise: 0.28,
    // It leaves the road at the height of the road.
    ramp: 0.01,
    indoors: true,
};

// The covered bridge on the way out of Grizzly River Run.
export const RIVER_EXIT: RaisedWay = {
    line: [
        [-16.8, 18.42],
        [-15.45, 18.68],
        [-14.75, 19.12],
    ],
    width: 0.28,
    // The ride's rafts pass below
    rise: 0.26,
    ramp: 0.5,
};

// The long ramp on the west bank of the river.
export const SCENIC_ROUTE: RaisedWay = {
    line: [
        [-17.5, 27],
        [-19.1, 26.33],
        [-20.6, 25.43],
        [-21.4, 24.45],
        [-21.69, 23.3],
        [-21.5, 22.1],
        [-20.8, 20.9],
        [-19.95, 20.05],
        [-19.55, 19.4],
        [-19.2, 18.6],
    ],
    width: 0.46,
    rise: 0.2,
    ramp: 1.2,
};

// The rope bridges between the lookouts of the Redwood Creek Challenge Trail.
const ROPE = { width: 0.17, rise: 0.22, ramp: 0.36 } as const;
export const ROPE_BRIDGES: readonly RaisedWay[] = [
    {
        line: [
            [-24.1, 25.92],
            [-25.5, 25.08],
        ],
        ...ROPE,
    },
    {
        line: [
            [-26, 25.78],
            [-24.7, 26.62],
        ],
        ...ROPE,
    },
    {
        line: [
            [-25.7, 24.84],
            [-26.75, 24.1],
        ],
        ...ROPE,
    },
];

// The way in for people who ride the Incredicoaster alone, up on to the boardwalk.
export const SINGLES_BRIDGE: RaisedWay = {
    line: [
        [-14.24, 48.88],
        [-14.6, 48.72],
        [-15.05, 48.58],
        [-15.4, 48.3],
    ],
    width: 0.24,
    rise: 0.3,
    ramp: 0.9,
    indoors: true,
};
// The covered bridge beside the one to the far side of the station, which it runs into.
export const COVERED_BRIDGE: RaisedWay = {
    line: [
        [-15.32, 50.72],
        [-14.62, 51.02],
        [-13.9, 51.2],
        [-13.56, 51.56],
    ],
    width: 0.24,
    rise: 0.34,
    ramp: 0.55,
    indoors: true,
};

// The paved walk on a stone wall along the water north of San Fransokyo's red bridge.
export const QUAY_WALK: RaisedWay = {
    line: [
        [-14.5, 33],
        [-13.9, 33.26],
        [-11.95, 33.24],
        [-10.85, 32.9],
        [-10.4, 32.25],
    ],
    width: 0.34,
    rise: 0.1,
    ramp: 0.35,
};

// The high deck of logs over the paths where the Redwood Creek Challenge Trail begins.
export const LOG_DECK: RaisedWay = {
    line: [
        [-22.62, 24.5],
        // Clear of the rail of the rope bridge that starts beside it
        [-24.06, 25.52],
    ],
    width: 0.3,
    rise: 0.4,
    ramp: 0.6,
};

export const WATERFRONT_WAYS: readonly RaisedWay[] = [
    PIER_BRIDGE,
    BOARDWALK,
    STATION_BRIDGE,
    LAGOON_WALK,
    TORII_BRIDGE,
    WHARF,
    MOUNTAIN_ROAD,
    VIEWPOINT,
    RIVER_EXIT,
    SCENIC_ROUTE,
    ...ROPE_BRIDGES,
    SINGLES_BRIDGE,
    COVERED_BRIDGE,
    QUAY_WALK,
    LOG_DECK,
];

// Where these lands lie.
export const WATERFRONT = { west: -42.8, east: -4.5, north: 5.5, south: 58 } as const;
export const onWaterfront = (x: number, z: number): boolean =>
    x > WATERFRONT.west && x < WATERFRONT.east && z > WATERFRONT.north && z < WATERFRONT.south;

const WIDEST_WALK = 0.74;

// Walks that the map draws in pieces or beside their decks, and the boardwalk, which is busy.
const WALKED = [
    BOARDWALK,
    STATION_BRIDGE,
    LAGOON_WALK,
    TORII_BRIDGE,
    WHARF,
    VIEWPOINT,
    RIVER_EXIT,
    ...ROPE_BRIDGES,
    SINGLES_BRIDGE,
    COVERED_BRIDGE,
    QUAY_WALK,
    LOG_DECK,
];
interface Walk {
    readonly line: RaisedWay['line'];
    readonly width: number;
    // On the ground below a raised deck.
    readonly under?: true;
    // How many times busier it is than other walks of its length.
    readonly weight?: number;
}
export const WATERFRONT_WALKS: readonly Walk[] = [
    ...WALKED.map(({ line, width }) => ({ line, width: Math.min(width - 0.12, WIDEST_WALK) })),
    // The lanes of the Incredicoaster's queue between its two bridges
    ...(
        [
            [-15.36, 50.05, -15.02, 49.02],
            [-15.2, 50, -14.9, 49.12],
            [-14.92, 50.22, -14.52, 49.16],
            [-15.36, 50.05, -15.2, 50],
            [-15.2, 50, -14.92, 50.22],
            [-15.02, 49.02, -14.9, 49.12],
            [-14.9, 49.12, -14.52, 49.16],
        ] as const
    ).map(([x0, z0, x1, z1]): Walk => {
        // People stand closer together in a queue than on a walk
        return {
            line: [
                [x0, z0],
                [x1, z1],
            ],
            width: 0.12,
            weight: 2,
        };
    }),
    // The path below the log deck, between its posts, which is too short to fill by its length
    {
        line: [
            [-23.8, 24.5],
            [-23, 25.64],
        ],
        width: 0.14,
        under: true,
        weight: 4,
    },
    // Over the way to the far side of the station
    {
        line: [
            [-13.6, 51.75],
            [-14.4, 51.5],
        ],
        width: 0.2,
    },
];
