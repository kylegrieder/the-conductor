import type { Put } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';

type Spot = readonly [x: number, z: number];

// The roof of the racers' long curved hall.
const CURVED = 1.125;
const DUCT: readonly Spot[] = [
    [11.95, 37.4],
    [11.75, 38.15],
    [11.2, 39.1],
    [10.45, 40.2],
    [9.55, 41.05],
];

// One straight length between each two spots of the line.
const DUCTS: readonly RoofPlan[] = DUCT.slice(1).map(([bx, bz], i) => {
    const [ax, az] = DUCT[i] ?? [bx, bz];
    const long = Math.hypot(bx - ax, bz - az);
    return {
        high: CURVED,
        turn: Math.atan2(az - bz, bx - ax),
        units: { patch: [[(ax + bx) / 2, (az + bz) / 2, long, 0.26, 0.14]] },
    };
});

// What the aerial photograph shows on the land's big plain roofs.
export const CARS_ROOFS: readonly RoofPlan[] = [
    ...DUCTS,
    // The hall behind the cones
    {
        high: 0.875,
        turn: 0.666,
        units: {
            patch: [[0.75, 32.35, 2.3, 0.75, 0.03]],
            white: [
                [1.3, 32, 0.75, 0.4, 0.14],
                [0.2, 32.8, 0.6, 0.38, 0.12],
            ],
        },
    },
    {
        high: 0.625,
        turn: 0.666,
        units: {
            plant: [
                [2.3, 30.75, 0.34, 0.12, 0.08],
                [2.72, 30.42, 0.34, 0.12, 0.08],
                [3.14, 30.09, 0.34, 0.12, 0.08],
            ],
        },
    },
];

export const addCarsRoofs = (put: Put): void =>
    CARS_ROOFS.forEach((plan) => addRoofPlan(put, plan));
