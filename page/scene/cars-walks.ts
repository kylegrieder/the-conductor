type Spot = readonly [x: number, z: number];

interface Walk {
    readonly line: readonly Spot[];
    readonly width: number;
}

// Walks between the cones and turntables, where the map's own paths run into the models.
export const CARS_WALKS: readonly Walk[] = [
    // Down the middle of Route 66, which guests have to themselves
    {
        line: [
            [-3.6, 30.94],
            [0.1, 35.44],
            [4.2, 40.42],
        ],
        width: 0.6,
    },
    // Cozy Cone's forecourt: in front of the cones, and from Route 66 past the canopy to its pool
    {
        line: [
            [1.35, 34.78],
            [2.05, 34.24],
            [2.62, 34.28],
            [3.02, 34.72],
            [3.3, 35.5],
            [3.36, 36.1],
        ],
        width: 0.16,
    },
    {
        line: [
            [0.95, 36.05],
            [1.22, 35.5],
            [1.28, 34.95],
        ],
        width: 0.24,
    },
    {
        line: [
            [1.95, 36.6],
            [2.5, 36],
            [2.42, 35.3],
            [2.3, 34.5],
        ],
        width: 0.26,
    },
    {
        line: [
            [2.5, 36],
            [3.3, 35.62],
        ],
        width: 0.3,
    },
    {
        line: [
            [1.32, 35.45],
            [2.35, 35.42],
        ],
        width: 0.14,
    },
    // Round Mater's Jingle Jamboree
    {
        line: [
            [-3.74, 29.5],
            [-3.62, 28.2],
            [-3.3, 27.65],
            [-2.2, 27.2],
            [0, 27.28],
            [1.1, 27.95],
            [1.32, 28.8],
            [0.82, 30],
        ],
        width: 0.3,
    },
    {
        line: [
            [-3.1, 30.35],
            [-2.3, 30.32],
            [-1.45, 30.86],
            [-0.66, 30.86],
        ],
        width: 0.2,
    },
    {
        line: [
            [-2.25, 30.3],
            [-1.86, 29.6],
        ],
        width: 0.2,
    },
    // Through the arch of rock from San Fransokyo Square
    {
        line: [
            [-7.1, 41.55],
            [-6.42, 42.16],
            [-5.6, 42.38],
        ],
        width: 0.5,
    },
];
