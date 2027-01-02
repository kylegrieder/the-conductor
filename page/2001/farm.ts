import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
} from 'three';

import { addWords } from '../scene/block-letters';
import { addBox, addPipe } from '../scene/boxes';
import type { Pieces, Put } from '../scene/pieces';
import { slopes } from '../scene/storefronts';
import { addFence, type Line } from '../scene/timber';
import { COWS, FARM_SHIFT, FARM_SIGN, GROVE, SILO, TRACTORS } from './solid';

const [BARN, TIMBER, YELLOW, BLUE] = ['#7c2a26', '#5b4636', '#f0b323', '#1f5fb8'];
const CROPS = [
    '#5f8f3c',
    '#87a245',
    '#c9a53c',
    '#4d7a3a',
    '#d06a8c',
    '#a4b45a',
    '#e3bd3a',
] as const;

function addBarn(put: Put): void {
    addBox(put, BARN, [4.2, 5.7], [0, 0.6], [20.8, 21.9]);
    put(slopes(1.7, 0.42, 1.25, 0.25), '#6e6a63', [4.95, 0.6, 21.35]);
    addBox(put, '#e9e2d2', [4.72, 5.18], [0, 0.4], [21.89, 21.92]);
    addBox(put, BARN, [4.75, 5.15], [0, 0.37], [21.91, 21.93]);
    for (const x of [4.32, 5.35])
        addBox(put, '#e9e2d2', [x, x + 0.22], [0.2, 0.38], [21.89, 21.92]);
    put(new CylinderGeometry(0.26, 0.26, 1.5, 16), '#e6e2d6', [SILO.x, 0.75, SILO.z]);
    put(new SphereGeometry(0.26, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), '#c9ccc8', [
        SILO.x,
        1.5,
        SILO.z,
    ]);
}

// A stand of crates under a wide brown roof, where the fruit was for sale.
function addFruitStand(pieces: Pieces): void {
    const put = pieces.group(0, FARM_SHIFT.stand);
    addBox(put, TIMBER, [8.3, 10.1], [0.44, 0.5], [20.9, 22]);
    for (const x of [8.36, 9.2, 10.04])
        for (const z of [20.96, 21.94])
            addBox(put, TIMBER, [x - 0.02, x + 0.02], [0, 0.44], [z - 0.02, z + 0.02]);
    addBox(put, '#6b4a34', [8.4, 10], [0, 0.17], [21.3, 21.8]);
    ['#d8412f', '#f0a030', '#f2cf3a', '#7fae3c', '#e8722a', '#c8352f'].forEach((colour, i) =>
        addBox(put, colour, [8.45 + i * 0.26, 8.67 + i * 0.26], [0.17, 0.21], [21.35, 21.78]),
    );
    addBox(put, '#e2702a', [8.55, 9.85], [0.5, 0.68], [21.94, 21.97]);
    const words = { gap: 0.108, base: 0.54, height: 0.1, colour: '#fdf3dc', flat: true } as const;
    addWords(
        pieces,
        { x: 9.2, z: 21.97 + FARM_SHIFT.stand, turn: 0, out: 0.006 },
        'FRESH FRUIT',
        words,
    );
}

function addCrops(put: Put): void {
    for (let row = 0; row < 14; row++) {
        const x = 5.7 + row * 0.39;
        addBox(put, '#6b4c33', [x - 0.03, x + 0.27], [0, 0.05], [24.15, 25.45]);
        for (let plant = 0; plant < 9; plant++)
            put(new IcosahedronGeometry(0.075, 0), CROPS[(row * 3) % CROPS.length] ?? '#5f8f3c', [
                x + 0.06 + ((plant + row) % 2) * 0.1,
                0.085,
                24.24 + plant * 0.14,
            ]);
    }
    const scarecrow = [8.42, 24.8] as const;
    addBox(put, TIMBER, [scarecrow[0] - 0.01, scarecrow[0] + 0.01], [0, 0.42], [24.79, 24.81]);
    addBox(
        put,
        '#c8323a',
        [scarecrow[0] - 0.15, scarecrow[0] + 0.15],
        [0.27, 0.33],
        [24.78, 24.82],
    );
    put(new ConeGeometry(0.08, 0.26, 7), '#c8323a', [scarecrow[0], 0.2, scarecrow[1]]);
    put(new SphereGeometry(0.045, 8, 6), '#e2c48a', [scarecrow[0], 0.4, scarecrow[1]]);
    put(new ConeGeometry(0.09, 0.07, 9), '#cfa550', [scarecrow[0], 0.455, scarecrow[1]]);
}

const FIELD_FENCE: Line = [
    [5.5, 0, 23.95],
    [11.3, 0, 23.95],
    [11.3, 0, 25.65],
    [5.5, 0, 25.65],
    [5.5, 0, 23.95],
];

// Caterpillar paid for the farm, and lent it tractors to climb on.
function addTractor(pieces: Pieces, [x, z, turn, size]: (typeof TRACTORS)[number]): void {
    const put = pieces.group(x, z, size, { turn });
    for (const side of [-0.17, 0.17]) {
        put(new BoxGeometry(0.1, 0.14, 0.52), '#26272a', [side, 0.08, 0]);
        for (const end of [-0.26, 0.26])
            put(new CylinderGeometry(0.07, 0.07, 0.1, 10).rotateZ(Math.PI / 2), '#26272a', [
                side,
                0.08,
                end,
            ]);
    }
    put(new BoxGeometry(0.22, 0.18, 0.42), YELLOW, [0, 0.24, 0.12]);
    put(new BoxGeometry(0.2, 0.12, 0.02), '#26272a', [0, 0.24, 0.335]);
    put(new BoxGeometry(0.24, 0.24, 0.2), '#36414a', [0, 0.34, -0.16]);
    put(new BoxGeometry(0.28, 0.03, 0.25), YELLOW, [0, 0.475, -0.16]);
    put(new CylinderGeometry(0.014, 0.014, 0.18, 6), '#26272a', [0.06, 0.41, 0.16]);
}

function addCow(pieces: Pieces, [x, z, turn, hide]: (typeof COWS)[number]): void {
    const put = pieces.group(x, z, 1, { turn });
    put(new BoxGeometry(0.11, 0.11, 0.26), '#f4f1ea', [0, 0.16, 0]);
    put(new BoxGeometry(0.114, 0.08, 0.1), hide, [0, 0.18, 0.02]);
    put(new BoxGeometry(0.07, 0.08, 0.11), hide, [0, 0.22, 0.17]);
    for (const [side, end] of [
        [-0.04, -0.1],
        [0.04, -0.1],
        [-0.04, 0.1],
        [0.04, 0.1],
    ] as const)
        put(new BoxGeometry(0.025, 0.11, 0.025), '#e9e4da', [side, 0.055, end]);
}

// Big blue pipes and a pump that children could play at watering with.
function addWaterworks(put: Put): void {
    for (const x of [11.9, 12.15])
        addPipe(
            put,
            BLUE,
            [
                [x, 0, 23.6],
                [x, 0.34, 23.6],
                [x, 0.34, 24.4],
                [x, 0, 24.4],
            ],
            0.045,
        );
    put(new BoxGeometry(0.5, 0.34, 0.4), BARN, [12.02, 0.17, 25]);
    put(slopes(0.58, 0.14, 0.48, 0.1), '#5f5a54', [12.02, 0.34, 25]);
}

function addGrove(put: Put): void {
    for (const [x, z] of GROVE) {
        put(new IcosahedronGeometry(0.2, 1), '#3f7434', [x, 0.25, z]);
        for (let i = 0; i < 7; i++) {
            const angle = i * 2.4;
            const at = [
                x + Math.cos(angle) * 0.18,
                0.2 + (i % 3) * 0.08,
                z + Math.sin(angle) * 0.18,
            ];
            const [ox = 0, oy = 0, oz = 0] = at;
            put(new IcosahedronGeometry(0.026, 0), '#f08a1c', [ox, oy, oz]);
        }
    }
}

// A crate of giant vegetables over the farm's name.
function addFarmSign(pieces: Pieces): void {
    const { x, z } = FARM_SIGN;
    const put = pieces.group(x, z);
    put(new BoxGeometry(0.72, 0.42, 0.16), '#a8633a', [0, 0.21, 0]);
    put(new BoxGeometry(0.66, 0.15, 0.17), '#3b2f6b', [0, 0.31, 0]);
    ['#4f9a3c', '#e2702a', '#8a3b8c', '#d8362c', '#6fb04a', '#f0b323'].forEach((colour, i) =>
        put(new IcosahedronGeometry(0.095, 1), colour, [
            -0.28 + i * 0.11,
            0.47 + (i % 2) * 0.05,
            0,
        ]),
    );
    const words = {
        gap: 0.062,
        base: 0.275,
        height: 0.066,
        colour: '#f6d24a',
        flat: true,
    } as const;
    addWords(pieces, { x, z, turn: 0, out: 0.092 }, 'BOUNTIFUL', words);
}

// Bountiful Valley Farm, where real crops grew until 2010.
export function addFarm(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBarn(pieces.group(0, FARM_SHIFT.barn));
    addFruitStand(pieces);
    addCrops(put);
    addFence(put, FIELD_FENCE, {
        colour: '#8d7a63',
        height: 0.13,
        bars: 2,
        gap: 0.3,
        thick: 0.014,
    });
    TRACTORS.forEach((tractor) => addTractor(pieces, tractor));
    COWS.forEach((cow) => addCow(pieces, cow));
    addWaterworks(put);
    addGrove(put);
    addFarmSign(pieces);
}
