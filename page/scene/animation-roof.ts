import type { RoofPlan, Unit } from './roof-units';

export const ANIMATION_ROOF = 1.32;
const WALL = 0.11;

const across = (west: number, east: number, z: number): Unit => [
    (west + east) / 2,
    z,
    east - west + WALL,
    WALL,
    0.16,
];
const along = (x: number, north: number, south: number): Unit => [
    x,
    (north + south) / 2,
    WALL,
    south - north - WALL,
    0.15,
];

// The low walls that fold round the machines of the animation building, as the aerial photograph shows them.
export const ANIMATION_MACHINES: RoofPlan = {
    high: ANIMATION_ROOF,
    units: {
        tan: [
            across(10.4, 11.82, 18.58),
            along(10.4, 18.58, 19.85),
            along(11.82, 18.58, 19.85),
            across(10.4, 11.82, 19.85),
            across(10.62, 11.25, 19.4),
            across(14.29, 15, 18.58),
            along(14.29, 18.58, 19.76),
            along(15.9, 18.7, 19.76),
            across(14.29, 15.9, 19.76),
            along(12.46, 19.65, 20.6),
            along(14, 19.72, 20.6),
            across(12.46, 14, 20.6),
            along(13.78, 19.1, 20.1),
            across(10.7, 12.23, 20.35),
            along(12.23, 20.35, 20.88),
            across(10.8, 12.23, 20.88),
            across(14.25, 15.95, 20.72),
            along(14.25, 20.72, 20.98),
            across(14.25, 15.6, 20.98),
            across(10.8, 13.1, 21.47),
            along(13.1, 21.1, 21.47),
            across(13.6, 15.25, 21.47),
        ],
        plant: [
            [11.1, 19.05, 0.7, 0.3, 0.1],
            [15.1, 19.2, 0.9, 0.3, 0.1],
            [9.95, 18.72, 0.6, 0.22, 0.1],
            [15.95, 21.58, 0.5, 0.2, 0.1],
        ],
        white: [[13.2, 19.85, 0.72, 0.72, 0.04]],
        sage: [[14.35, 17.95, 4.1, 0.24, 0.03]],
        patch: [
            [11.4, 20.62, 1, 0.2, 0.06],
            [11.9, 21.24, 1.2, 0.18, 0.08],
            [15.1, 20.35, 1, 0.16, 0.05],
            [9.9, 20.1, 0.5, 0.9, 0.03],
        ],
    },
};
