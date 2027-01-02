import type { Put } from './pieces';
import { addRoofPlan, type RoofPlan, type Unit } from './roof-units';

const row = (count: number, at: (i: number) => Unit): readonly Unit[] =>
    Array.from({ length: count }, (_, i) => at(i));

// What the aerial photograph shows on the big plain halls behind the pier.
export const PIER_ROOFS: readonly RoofPlan[] = [
    {
        high: 1.25,
        units: { plant: row(11, (i) => [-9.25, 46.3 + i * 0.93, 0.34, 0.1, 0.07]) },
    },
    {
        high: 1,
        units: { plant: row(4, (i) => [-12.92, 54.16 + i * 0.86, 0.24, 0.12, 0.07]) },
    },
    // The hall under the coaster's first hill
    {
        high: 1,
        turn: -0.464,
        units: {
            white: [
                [-25.8, 53.95, 1.7, 0.34, 0.14],
                [-24.9, 55.76, 1.9, 0.38, 0.16],
                [-26.75, 55.25, 1.2, 0.26, 0.12],
                [-27.25, 54.45, 0.45, 0.4, 0.1],
            ],
        },
    },
    {
        high: 1.25,
        turn: -0.5,
        units: { plant: row(5, (i) => [-34.4 + i * 0.95, 49.9 + i * 0.52, 0.32, 0.14, 0.07]) },
    },
];

export const addPierRoofs = (put: Put): void =>
    PIER_ROOFS.forEach((plan) => addRoofPlan(put, plan));
