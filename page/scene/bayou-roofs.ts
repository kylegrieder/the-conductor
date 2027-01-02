import type { Put } from './pieces';
import { addRoofPlan, type RoofPlan, type Unit } from './roof-units';

// How the Haunted Mansion's show building and the hall by the back road lie.
const [SHOW, HALL] = [0.558, 0.275];

const HOODS = [
    [-34.71, -26.43],
    [-33.7, -27.12],
    [-33.85, -25.47],
    [-32.88, -26],
    [-31.6, -27.2],
] as const;

// What the aerial photograph shows on the land's big plain roofs.
export const BAYOU_ROOFS: readonly RoofPlan[] = [
    {
        high: 0.744,
        turn: SHOW,
        units: {
            dark: [[-33.15, -26.78, 2.9, 0.07, 0.07]],
            plant: HOODS.map(([x, z]): Unit => [x, z, 0.12, 0.5, 0.11]),
            patch: [
                [-36.5, -28.1, 0.2, 0.2, 0.06],
                [-35.9, -26.6, 0.2, 0.2, 0.06],
                [-31.5, -25.3, 0.2, 0.2, 0.06],
            ],
        },
    },
    {
        high: 0.744,
        turn: -0.078,
        units: { dark: [[-32.85, -28.31, 0.07, 1.9, 0.05]] },
    },
    {
        high: 0.875,
        turn: HALL,
        units: {
            brown: [
                [-40.03, -42.28, 0.35, 0.4, 0.14],
                [-39.27, -40.1, 0.4, 0.35, 0.14],
            ],
            tan: [
                [-39.68, -41.19, 1.1, 0.24, 0.12],
                [-39.47, -40.58, 1, 0.24, 0.12],
            ],
            patch: [[-38.7, -41.55, 0.07, 3.6, 0.07]],
        },
    },
];

export const addBayouRoofs = (put: Put): void =>
    BAYOU_ROOFS.forEach((plan) => addRoofPlan(put, plan));
