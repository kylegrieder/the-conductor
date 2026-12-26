import { GATE_LANES } from './entrance-gate';

type Spot = readonly [x: number, z: number];

export interface BuenaWalk {
    readonly line: readonly Spot[];
    readonly width: number;
    // How many times busier it is than other walks of its length.
    readonly weight?: number;
}

const walk = (width: number, ...line: readonly Spot[]): BuenaWalk => ({ line, width });

const busy = (weight: number, line: BuenaWalk): BuenaWalk => ({ ...line, weight });

// Walks beside the trolley's rails, through the gates and round the works on the Esplanade.
export const BUENA_WALKS: readonly BuenaWalk[] = [
    // Through every other lane of the gates
    ...GATE_LANES.filter((_, i) => i % 2 === 0).map((x) => walk(0.2, [x, 2.9], [x, 4.75])),
    // The square inside the gates
    walk(0.5, [0.2, 4.7], [0.35, 5.7], [0.45, 6.7]),
    walk(0.3, [-0.7, 4.8], [-0.45, 5.7], [-0.1, 6.5]),
    walk(0.3, [1.1, 4.8], [1.05, 5.9], [0.95, 7.1]),
    walk(0.4, [-0.9, 5], [1.2, 5]),
    busy(2, walk(0.25, [0.55, 6.7], [0.8, 7.7], [0.83, 8.6])),
    // Both pavements, under the bridge and as far as the circle
    busy(1.5, walk(0.34, [-0.1, 8.2], [-0.06, 9.4], [-0.06, 10.3], [-0.08, 12.5])),
    busy(1.5, walk(0.18, [0.82, 8.6], [0.8, 9.9], [0.8, 11.3])),
    walk(0.18, [0.8, 11.3], [0.75, 12.3], [0.72, 13.2]),
    walk(0.3, [-0.1, 12.5], [-0.5, 13.4], [-1, 13.95], [-1.9, 14.05]),
    walk(0.3, [0.7, 13.3], [0.55, 14.4], [0.15, 15.2], [0, 15.75]),
    // Between the rails and the garden of the circle
    walk(
        0.14,
        ...Array.from({ length: 17 }, (_, i): Spot => {
            const angle = (i / 16) * Math.PI * 2;
            return [-2.04 + Math.sin(angle) * 1.14, 16.22 + Math.cos(angle) * 1.14];
        }),
    ),
    // In front of Carthay Circle, along both of its terraces
    walk(0.22, [0.2, 16.62], [3.4, 16.62]),
    walk(0.12, [-1.4, 18.4], [-1.4, 20.4]),
    walk(0.3, [-1.9, 18.2], [-2.1, 19.4], [-2, 21]),
    // The brown square of the Esplanade
    walk(0.9, [-0.9, -2.7], [-0.75, 0], [-1, 2.9]),
    walk(0.9, [1.4, -2.7], [1.25, 0], [1.5, 2.9]),
    walk(0.7, [-1.5, 1.2], [2.4, 1.2]),
    walk(0.7, [-1.5, -1.2], [2.4, -1.2]),
    walk(0.6, [0.3, -3], [0.25, -0.75]),
    walk(0.6, [0.25, 0.85], [0.3, 2.9]),
    // Past the west booths, on the pink paving
    walk(0.4, [-3.4, -3.4], [-3.4, 0.6]),
    // Both sides of the works
    walk(0.36, [3.95, -3.1], [3.95, 0], [3.95, 3.2]),
    busy(1.6, walk(0.4, [6.3, -3.2], [6.3, 3.3])),
    walk(0.4, [4, -3.25], [7.6, -3.3]),
];
