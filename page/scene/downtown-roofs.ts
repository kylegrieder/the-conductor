import { CylinderGeometry, RingGeometry } from 'three';

import { addBox, type Span } from './boxes';
import type { Pieces, Put } from './pieces';
import { addParasol } from './pool-deck';
import { addKerb, addRoofPlan, type RoofPlan } from './roof-units';
import { band, slopes } from './shapes';

const [CREAM, WHITE, SLATE, DARK] = ['#dccaa8', '#f1f0ea', '#4d5358', '#3c4043'];

// What lies on each roof, read off a public aerial photograph.
const PLANS: readonly RoofPlan[] = [
    // The bowling alley: its hall, then the service strip and the three low roofs beside it
    {
        high: 1.6,
        turn: 0.26,
        units: {
            plant: [
                [-36.15, -6.75, 0.26, 0.55, 0.16],
                [-35.98, -5.95, 0.16, 0.5, 0.12],
                [-36.45, -6.25, 0.5, 0.1, 0.1],
                [-35.65, -6.15, 0.26, 0.3, 0.14],
                [-34.9, -5, 0.24, 0.34, 0.09],
            ],
            patch: [
                [-36.25, -5.85, 0.5, 0.5, 0.03],
                [-35.85, -5.35, 0.16, 0.5, 0.1],
            ],
            dark: [
                [-36.5, -5.5, 0.1, 0.4, 0.08],
                [-35.45, -7.45, 0.16, 0.16, 0.03],
            ],
        },
    },
    {
        high: 1.1,
        turn: 0.26,
        units: {
            plant: [
                [-37.78, -6.2, 0.28, 0.8, 0.2],
                [-37.6, -5.15, 0.28, 0.72, 0.2],
                [-37.15, -4.75, 0.4, 0.16, 0.12],
                [-37.12, -4.45, 0.44, 0.18, 0.12],
                [-37.2, -3.82, 0.18, 0.28, 0.14],
            ],
            white: [[-37.22, -6.15, 0.26, 0.24, 0.09]],
            dark: [
                [-37.4, -6.45, 0.22, 0.2, 0.13],
                [-37.15, -5.55, 0.22, 0.44, 0.1],
                [-38, -5.95, 0.1, 0.5, 0.07],
            ],
        },
    },
    { high: 1.17, turn: 0.26, units: { white: [[-38.45, -3.42, 0.58, 0.32, 0.14]] } },
    // The curved shops north of the ring
    {
        high: 1.3,
        turn: -0.55,
        units: {
            dark: [
                [-36.75, -2.55, 0.9, 0.09, 0.03],
                [-35.45, -1.75, 2.1, 0.09, 0.03],
                [-34.36, -1.05, 0.3, 0.44, 0.09],
                [-35.6, -2.32, 0.34, 0.2, 0.07],
            ],
            white: [
                [-36.15, -2.72, 0.2, 0.18, 0.12],
                [-34.92, -1.32, 0.18, 0.18, 0.12],
                [-34.8, -1.12, 0.18, 0.18, 0.12],
                [-34.2, -1.5, 0.12, 0.2, 0.09],
            ],
            plant: [
                [-36.48, -2.88, 0.12, 0.12, 0.12],
                [-35.85, -2.4, 0.3, 0.14, 0.09],
                [-34.35, -1.75, 0.5, 0.2, 0.06],
            ],
            patch: [
                [-36.6, -2.12, 0.7, 0.36, 0.03],
                [-35.5, -1.4, 0.6, 0.24, 0.03],
            ],
        },
    },
    // The wide roof south of it, patched and dotted with vents
    {
        high: 1.22,
        units: {
            patch: [
                [-39.7, 1.6, 0.42, 1.1, 0.03],
                [-39.3, 2.9, 0.4, 0.9, 0.03],
                [-38.2, 3.28, 1.5, 0.22, 0.03],
                [-36.4, 3.2, 0.8, 0.36, 0.03],
                [-35.3, 3.3, 0.36, 0.7, 0.03],
            ],
            brown: [
                [-39.6, 2.35, 0.24, 0.24, 0.12],
                [-37.68, 3.22, 0.16, 0.16, 0.1],
                [-35.77, 3.76, 0.3, 0.26, 0.12],
                [-35.45, 2.88, 0.18, 0.18, 0.09],
                [-38.7, 3.48, 0.12, 0.08, 0.06],
            ],
            plant: [
                [-38.6, 2.28, 0.32, 0.18, 0.13],
                [-36.6, 3.38, 0.28, 0.14, 0.1],
                [-36.1, 3.02, 0.56, 0.18, 0.09],
                [-39.1, 2.35, 0.12, 0.1, 0.08],
                [-39.36, 3.42, 0.2, 0.08, 0.06],
            ],
            dark: [
                [-39.7, 1.16, 0.12, 0.12, 0.1],
                [-39.7, 1.5, 0.12, 0.12, 0.1],
                [-39.7, 1.82, 0.12, 0.12, 0.1],
                [-38.95, 1.58, 0.14, 0.1, 0.09],
                [-39.45, 2.68, 0.1, 0.1, 0.09],
                [-39.45, 3, 0.1, 0.1, 0.09],
                [-38.2, 3.02, 0.12, 0.1, 0.09],
                [-37.35, 3.3, 0.1, 0.1, 0.09],
                [-39.8, 3.38, 0.1, 0.12, 0.09],
                [-35.95, 3.42, 0.1, 0.12, 0.1],
            ],
        },
    },
    {
        high: 0.92,
        units: {
            dark: [
                [-34.95, 4.35, 0.4, 0.3, 0.12],
                [-34.95, 4.9, 0.4, 0.46, 0.12],
            ],
        },
    },
    // The clothes shop's plant, the food hall and its kitchens
    {
        high: 0.98,
        units: {
            dark: [[-51.76, 4.45, 0.42, 1.78, 0.03]],
            white: [
                [-51.86, 3.7, 0.16, 0.26, 0.12],
                [-51.66, 4.35, 0.12, 0.7, 0.12],
                [-51.88, 4.9, 0.14, 0.5, 0.14],
            ],
        },
    },
    {
        high: 1.02,
        units: {
            patch: [[-52.35, 7.45, 0.92, 3.5, 0.03]],
            white: [
                [-52.27, 7.45, 0.46, 3.24, 0.12],
                ...[7.1, 7.9, 8.6].map((z) => [-53.48, z, 0.44, 0.09, 0.1] as const),
            ],
            dark: [
                [-53.48, 7.5, 0.16, 3.4, 0.03],
                [-52.25, 6.65, 0.2, 0.34, 0.2],
                [-52.25, 7.5, 0.16, 0.4, 0.2],
                [-52.2, 8.2, 0.2, 0.2, 0.2],
                [-52.7, 7.8, 0.14, 0.14, 0.12],
                [-51.75, 6.45, 0.1, 0.1, 0.07],
                [-51.75, 8.4, 0.12, 0.12, 0.07],
            ],
        },
    },
    {
        high: 0.72,
        units: {
            dark: [[-50.9, 7.65, 0.4, 0.86, 0.03]],
            white: [
                [-50.98, 7.6, 0.1, 0.6, 0.12],
                [-50.8, 7.7, 0.1, 0.6, 0.12],
            ],
        },
    },
    // The pub's glazed slots, and the slatted screen over its plant
    {
        high: 1.02,
        units: {
            dark: [
                [-55.62, 10.72, 1.1, 0.64, 0.03],
                ...[11.2, 11.38, 11.56, 11.74].map((z) => [-56.34, z, 0.34, 0.08, 0.03] as const),
            ],
            plant: Array.from({ length: 7 }, (_, i) => [
                ...([-56.06 + i * 0.147, 10.72, 0.05, 0.6, 0.12] as const),
            ]),
        },
    },
    {
        high: 1.05,
        units: {
            dark: [-56.6, -56.25, -55.9, -55.55, -55.2].map((x) => [x, 9.55, 0.16, 0.3, 0.03]),
        },
    },
    // The dumpling house's well, crossed by slats
    {
        high: 0.83,
        units: {
            brown: Array.from({ length: 8 }, (_, i) => [
                ...([-59.5, 5.45 + i * 0.27, 1.1, 0.07, 0.05] as const),
            ]),
            plant: [
                [-59.75, 5.72, 0.22, 0.24, 0.12],
                [-59.2, 5.72, 0.16, 0.34, 0.12],
                [-59.8, 6.7, 0.24, 0.6, 0.13],
                [-59.25, 6.85, 0.22, 0.44, 0.12],
            ],
            white: [[-59.55, 7.3, 0.5, 0.12, 0.1]],
        },
    },
    {
        high: 0.58,
        units: { patch: [[-59.8, 8.72, 1.1, 0.5, 0.03]], plant: [[-60.7, 8.9, 0.2, 0.3, 0.06]] },
    },
];

// The tan walk on the roof that follows the curve round the ring.
function addPromenade(put: Put): void {
    const inner = [
        [-38.34, 1],
        [-38.04, 1.58],
        [-37.24, 2.27],
        [-36.1, 2.38],
    ];
    const outer = [
        [-38.66, 1.05],
        [-38.36, 1.78],
        [-37.4, 2.56],
        [-36.12, 2.68],
    ];
    const at = (line: typeof inner, y: number) => line.map(([x = 0, z = 0]) => [x, y, z]);
    put(band(at(inner, 1.2), at(inner, 1.33)), '#a5927a', [0, 0, 0]);
    put(band(at(inner, 1.33), at(outer, 1.3)), '#c6b596', [0, 0, 0]);
    put(band(at(outer, 1.3), at(outer, 1.2)), '#a5927a', [0, 0, 0]);
}

// The beer garden above the shops' eastern end: maroon parasols below timbers hung with white cloths.
function addBeerGarden(pieces: Pieces): void {
    const put = pieces.group(-33.2, -0.9, 1, { turn: 1.087 });
    const timber = '#8a5236';
    for (const z of [-0.42, 0.42]) {
        for (const x of [-0.96, -0.32, 0.32, 0.96]) {
            addBox(put, timber, [x - 0.022, x + 0.022], [0.63, 1.2], [z - 0.022, z + 0.022]);
        }
        addBox(put, timber, [-1.12, 1.12], [1.2, 1.245], [z - 0.025, z + 0.025]);
    }
    for (let i = 0; i < 7; i++) {
        const x = -0.96 + i * 0.32;
        addBox(put, timber, [x - 0.018, x + 0.018], [1.24, 1.275], [-0.56, 0.56]);
        if (i === 6) continue;
        for (const z of [-0.21, 0.21]) {
            const cloth = band(
                [
                    [x + 0.02, 1.25, z - 0.19],
                    [x + 0.3, 1.25, z - 0.19],
                ],
                [
                    [x + 0.02, 1.25, z + 0.19],
                    [x + 0.03, 1.25, z + 0.19],
                ],
            );
            put(cloth, i % 2 ? WHITE : CREAM, [0, 0, 0]);
        }
    }
    for (const x of [-0.64, 0, 0.64]) addParasol(put, x, 0.02, '#7e2a34', 0.63);
}

const HALL_ROOF = 1.12;

// A ball court under a net, left on the roof of the old sports hall.
function addCourt(put: Put): void {
    const flat = (x: Span, z: Span) => addBox(put, '#a2605a', x, [HALL_ROOF, HALL_ROOF + 0.055], z);
    addKerb(put, WHITE, [-63.05, -58.3], [HALL_ROOF - 0.02, 1.2], [-3.75, 0.35], 0.09);
    addBox(put, '#7d9a78', [-62.45, -58.9], [1.1, 1.15], [-3.5, -0.42]);
    flat([-62.2, -62.1], [-3.1, -0.5]);
    flat([-62.1, -60.3], [-0.6, -0.5]);
    flat([-59.3, -59.18], [-3.3, -1.75]);
    flat([-62.1, -61.45], [-2.12, -1.62]);
    const ring = new RingGeometry(0.62, 0.95, 18, 1, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
    put(ring, '#a2605a', [-61.62, 1.153, -2.55]);
    const diagonal = new CylinderGeometry(0.06, 0.06, 1.5, 4).rotateX(Math.PI / 2);
    put(diagonal, '#a2605a', [-59.78, 1.11, -1.17], (line) => (line.rotation.y = -0.68));
    for (const [x, z] of [
        [-62.3, -3.2],
        [-61.6, -3.2],
        [-60, -3.25],
        [-59.4, -2.95],
        [-61.6, -2.85],
        [-60.6, -2.35],
        [-60.5, -1.9],
        [-62.3, -1.6],
        [-61.5, -1.2],
        [-60.8, -0.72],
        [-59.7, -0.72],
    ] as const) {
        addBox(put, '#5f7461', [x - 0.12, x + 0.12], [1.14, 1.22], [z - 0.1, z + 0.1]);
    }
    for (const x of [-62.4, -61.55, -60.7, -59.85, -59]) {
        addBox(put, DARK, [x - 0.01, x + 0.01], [1.26, 1.275], [-3.5, -0.42]);
        for (const z of [-3.48, -0.44]) {
            addBox(put, DARK, [x - 0.012, x + 0.012], [1.14, 1.27], [z - 0.012, z + 0.012]);
        }
    }
    for (const z of [-3.3, -2.6, -1.9, -1.2, -0.5]) {
        addBox(put, DARK, [-62.45, -58.9], [1.268, 1.283], [z - 0.01, z + 0.01]);
    }
    put(slopes(1.2, 0.16, 1.94, 0.35), '#dfe7ef', [-63.68, 0.68, -1.7]);
}

// The stepped parapets of the temple, its two wells of plant, and the raised box in the middle.
function addTempleRoof(put: Put): void {
    const wider = ([from, to]: Span): Span => [from - 0.012, to + 0.012];
    const kerb = (x: Span, low: number, z: Span) =>
        addKerb(put, CREAM, wider(x), [low - 0.02, low + 0.05], wider(z), 0.07);
    kerb([-55.35, -52.6], 0.6, [-6.7, -1.5]);
    kerb([-55.05, -52.8], 0.86, [-6.5, -2.9]);
    kerb([-54.9, -53.1], 1.06, [-4.98, -3.1]);
    kerb([-54.35, -53.6], 1.3, [-4.7, -3.75]);
    for (const [north, south, high] of [
        [-6.38, -5.8, 0.86],
        [-5.68, -5.08, 0.86],
    ] as const) {
        const x: Span = [-54.85, -53.05];
        kerb(x, high + 0.04, [north, south]);
        addBox(
            put,
            DARK,
            [x[0] + 0.05, x[1] - 0.05],
            [high - 0.01, high + 0.03],
            [north + 0.05, south - 0.05],
        );
        for (let i = 0; i < 5; i++) {
            const at = x[0] + 0.22 + i * 0.34;
            addBox(
                put,
                WHITE,
                [at - 0.08, at + 0.08],
                [high, high + 0.13],
                [north + 0.12, south - 0.12],
            );
        }
    }
    kerb([-55.93, -55.23], 0.95, [-2.95, -2.25]);
}

// The courtyard at the heart of the Creole restaurant, below slopes, between two decks of skylights.
export function addCourtyard(put: Put): void {
    const [low, high] = [1.02, 1.3];
    addBox(put, '#6d4b3a', [-1.08, -0.66], [low, high], [-0.6, 0.45]);
    addBox(put, '#6d4b3a', [0.66, 1.08], [low, high], [-0.6, 0.45]);
    addBox(put, '#5d5f5e', [-1.08, 1.08], [low, high - 0.03], [0.44, 0.66]);
    addKerb(put, WHITE, [-0.68, 0.68], [low, high + 0.05], [-0.6, 0.46], 0.05);
    addKerb(put, SLATE, [-0.62, 0.62], [low, high + 0.02], [-0.54, 0.4], 0.25, 0.16);
    addBox(put, '#6a3f38', [-0.36, 0.36], [low - 0.01, low + 0.03], [-0.28, 0.14]);
    for (const side of [-0.98, -0.78, 0.78, 0.98]) {
        for (const z of [-0.42, -0.1, 0.22]) {
            addBox(
                put,
                '#a5cbd0',
                [side - 0.07, side + 0.07],
                [high - 0.01, high + 0.03],
                [z - 0.1, z + 0.1],
            );
        }
    }
    for (const [x, wide] of [
        [-0.55, 0.12],
        [0, 0.36],
        [0.6, 0.14],
        [0.86, 0.12],
    ] as const) {
        addBox(put, WHITE, [x - wide / 2, x + wide / 2], [high - 0.04, high + 0.06], [0.5, 0.62]);
    }
}

export function addDowntownRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    PLANS.forEach((plan) => addRoofPlan(put, plan));
    addPromenade(put);
    addBeerGarden(pieces);
    addCourt(put);
    addTempleRoof(put);
}
