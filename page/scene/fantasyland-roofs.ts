import { addBlockHouse } from './flat-roofs';
import type { Pieces } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';

// The drawn heights of the two great halls, which hide the village's rides.
const [LOW, HIGH] = [0.75, 0.825];

// The western hall's roof is weathered to a grey-green, on both of its levels.
const [SAGE, LIFT] = ['#a2a494', 0.015];
const WEATHERED = [
    {
        high: LOW + LIFT,
        outline: [
            [-5.45, -45.1],
            [-4.45, -43.75],
            [-1.85, -45.7],
            [-1.7, -46.4],
            [-2.1, -46.7],
            [-2.85, -47.75],
            [-4, -47.1],
            [-3.95, -46.2],
        ],
    },
    {
        high: HIGH + LIFT,
        outline: [
            [-4.3, -43.45],
            [-3.85, -42.85],
            [-3.05, -43.35],
            [-2, -41.75],
            [-1.2, -42.35],
            [-0.85, -42.9],
            [-1.1, -43.3],
            [-0.95, -43.85],
            [-2.15, -45.25],
        ],
    },
] as const;

// The machines that the aerial photograph shows on them, west and east.
const HALLS: readonly RoofPlan[] = [
    {
        high: LOW + LIFT,
        turn: 0.82,
        units: {
            white: [
                [-3.62, -45.75, 0.66, 0.28, 0.12],
                [-4.2, -46.5, 0.16, 0.42, 0.07],
                [-4.55, -46.75, 0.16, 0.42, 0.07],
                [-3.9, -44.6, 0.3, 0.3, 0.1],
            ],
            patch: [
                [-4.6, -45.6, 0.06, 1.2, 0.04],
                [-3.3, -46.3, 0.9, 0.06, 0.04],
            ],
            dark: [[-3.5, -44.95, 0.1, 0.6, 0.05]],
            plant: [
                [-4.3, -45.3, 0.3, 0.3, 0.1],
                [-2.9, -46.6, 0.24, 0.24, 0.08],
            ],
        },
    },
    {
        high: HIGH + LIFT,
        turn: 0.82,
        units: {
            white: [
                [-3.12, -43.9, 0.34, 0.34, 0.1],
                [-1.5, -43, 0.16, 0.16, 0.1],
                [-1.75, -42.75, 0.16, 0.16, 0.1],
                [-2, -42.5, 0.16, 0.16, 0.1],
            ],
            patch: [[-2.65, -43.6, 0.06, 1.3, 0.04]],
            dark: [
                [-2.4, -44.7, 0.3, 0.2, 0.07],
                [-1.8, -44.6, 0.36, 0.1, 0.06],
            ],
            plant: [
                [-2.2, -43.5, 0.5, 0.22, 0.1],
                [-1.4, -43.6, 0.3, 0.3, 0.12],
            ],
        },
    },
    {
        high: LOW,
        turn: 0.62,
        units: {
            glass: [
                [3.35, -46.75, 0.5, 0.26, 0.05],
                [3, -42.85, 0.14, 0.14, 0.06],
                [3.75, -42.75, 0.14, 0.14, 0.06],
                [2.45, -43.15, 0.14, 0.14, 0.06],
            ],
            white: [
                [4.56, -44.55, 0.34, 0.5, 0.13],
                [3.75, -43.95, 0.36, 0.26, 0.1],
                [5.1, -43.9, 0.3, 0.3, 0.1],
                [2.9, -44.85, 0.26, 0.5, 0.12],
                [3.95, -46.4, 0.24, 0.24, 0.08],
            ],
            plant: [
                [3.55, -45.1, 0.42, 0.36, 0.12],
                [2.75, -44.25, 0.3, 0.3, 0.1],
                [4.6, -43.9, 0.9, 0.08, 0.05],
                [4.35, -43.55, 0.9, 0.08, 0.05],
            ],
            dark: [
                [4.55, -44.95, 0.5, 0.1, 0.05],
                [3.3, -43.4, 0.56, 0.24, 0.07],
            ],
            patch: [
                [4.3, -45.85, 1.3, 0.06, 0.04],
                [3, -45.75, 0.06, 1, 0.04],
                [3.5, -44.55, 2, 0.06, 0.05],
                [3.6, -43.2, 1.8, 0.06, 0.05],
                [4.9, -45.1, 0.06, 1.3, 0.05],
            ],
        },
    },
];

export function addFantasylandRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { high, outline } of WEATHERED) {
        addBlockHouse(put, { outline, from: high - LIFT, high, wall: SAGE, roof: SAGE });
    }
    HALLS.forEach((hall) => addRoofPlan(put, hall));
}
