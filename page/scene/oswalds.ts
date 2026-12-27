import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { CREAM, TILE } from './buena-fronts';
import { WALL as GLOW } from './architecture';
import { addLetter } from './block-letters';
import { addBox } from './boxes';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addTimber } from './timber';

const [WALL, RED, GLASS] = ['#e8d8b0', '#a8342c', '#3d4a4c'];
// Its canopy faces the trolley's rails, which run past it at a slant.
const STATION = { x: -0.765, z: 7.425, turn: 2.356 } as const;
const [HALF, DEEP] = [0.36, 0.3];
const [UNDER, TOP] = [0.36, 0.45];
const SHOP = { back: -0.24, front: -0.02 } as const;
const POSTS = [-0.29, 0.29].map((x) => [x, 0.1] as const);
const PUMPS = [-0.12, 0.12].map((x) => [x, 0.09] as const);

const BOOTH = { x: -1.68, z: 6.4, radius: 0.15 } as const;

function addCanopy(put: Put): void {
    const middle = -0.02;
    put(new BoxGeometry(HALF * 2, TOP - UNDER, DEEP + 0.12), WALL, [0, (UNDER + TOP) / 2, middle]);
    for (const y of [UNDER + 0.012, UNDER + 0.045, TOP - 0.008]) {
        put(new BoxGeometry(HALF * 2 + 0.015, 0.012, DEEP + 0.135), RED, [0, y, middle]);
    }
    put(new BoxGeometry(HALF * 1.9, 0.014, DEEP + 0.08), '#8d3b33', [0, TOP + 0.007, middle]);
    // Bulbs under the canopy
    put(
        new BoxGeometry(HALF * 1.8, 0.012, 0.18),
        '#fff0cf',
        [0, UNDER - 0.003, 0.09],
        undefined,
        GLOW.neon,
    );
    for (const [x, z] of POSTS) {
        put(new CylinderGeometry(0.018, 0.022, UNDER, 7), RED, [x, UNDER / 2, z]);
        put(new BoxGeometry(0.09, 0.05, 0.04), RED, [x, TOP + 0.03, 0.17]);
    }
    // A wavy red board stands for its name in script
    for (let i = 0; i < 7; i++) {
        const y = TOP + 0.055 + (i % 2) * 0.012 + (i === 0 ? 0.03 : 0);
        put(
            new BoxGeometry(0.066, i ? 0.08 : 0.15, 0.03),
            '#e0332c',
            [(i - 3) * 0.086, y, 0.182],
            (bit) => {
                bit.rotation.z = -0.35;
            },
            GLOW.neon,
        );
    }
}

function addShop(put: Put): void {
    const { back, front } = SHOP;
    const middle = (back + front) / 2;
    put(new BoxGeometry(0.6, UNDER, front - back), WALL, [0, UNDER / 2, middle]);
    for (const x of [-0.19, 0.19]) {
        put(new BoxGeometry(0.17, 0.17, 0.012), GLASS, [x, 0.2, front + 0.004]);
    }
    put(new BoxGeometry(0.1, 0.26, 0.012), RED, [0, 0.13, front + 0.004]);
    // The pylon over the shop, stepped at the top
    const steps = [
        [0.11, UNDER, 0.98],
        [0.085, 0.98, 1.05],
        [0.055, 1.05, 1.1],
    ] as const;
    for (const [half, from, to] of steps) {
        const at = [0.18, (from + to) / 2, -0.15] as const;
        put(new BoxGeometry(half * 2, to - from, half * 1.6), '#efe6cc', at);
    }
}

function addPumps(put: Put): void {
    for (const [x, z] of PUMPS) {
        put(new BoxGeometry(0.05, 0.13, 0.045), RED, [x, 0.065, z]);
        put(new CylinderGeometry(0.017, 0.017, 0.09, 7), '#dfe8e6', [x, 0.17, z]);
        put(new CylinderGeometry(0.024, 0.024, 0.02, 7), RED, [x, 0.222, z]);
    }
}

// The little round tiled booth where the trolley used to start.
function addBooth(put: Put): void {
    const { x, z, radius } = BOOTH;
    put(new CylinderGeometry(radius, radius, 0.36, 10), CREAM, [x, 0.18, z]);
    around(5, (angle) => {
        const at = [
            x + Math.sin(angle) * radius * 0.97,
            0.22,
            z + Math.cos(angle) * radius * 0.97,
        ] as const;
        put(new BoxGeometry(0.09, 0.13, 0.02), GLASS, at, (pane) => {
            pane.rotation.y = angle;
        });
    });
    put(new ConeGeometry(radius + 0.06, 0.14, 10), TILE, [x, 0.43, z]);
    addTimber(put, '#c9a24a', [x, 0.49, z], [x, 0.56, z], 0.012);
}

// The three red letters down the pylon's front and back.
function addGas(pieces: Pieces): void {
    const { x, z, turn } = STATION;
    for (const side of [-1, 1]) {
        const [across, out] = [0.18, -0.15 + side * 0.092];
        const at = [
            x + Math.cos(turn) * across + Math.sin(turn) * out,
            z - Math.sin(turn) * across + Math.cos(turn) * out,
        ] as const;
        const put = pieces.group(at[0], at[1], 1, { turn: side > 0 ? turn : turn + Math.PI });
        [...'GAS'].forEach((letter, i) =>
            addLetter(put, letter, 0.8 - i * 0.16, {
                colour: '#e0332c',
                height: 0.13,
                thick: 0.03,
                glow: true,
            }),
        );
    }
}

const CAR = [0.52, 0.02] as const;

// A cream motor car from the thirties, parked beside the pumps.
function addMotorCar(put: Put): void {
    const [x, z] = CAR;
    const [cream, dark] = ['#efe4c2', '#2b2a28'];
    addBox(put, cream, [x - 0.055, x + 0.055], [0.045, 0.105], [z - 0.17, z + 0.17]);
    addBox(put, cream, [x - 0.052, x + 0.052], [0.1, 0.165], [z - 0.13, z + 0.04]);
    addBox(put, dark, [x - 0.054, x + 0.054], [0.115, 0.148], [z - 0.115, z + 0.03]);
    addBox(put, '#c9ccca', [x - 0.035, x + 0.035], [0.05, 0.1], [z + 0.165, z + 0.18]);
    for (const side of [-1, 1]) {
        const out = x + side * 0.06;
        addBox(put, '#d9c89a', [out - 0.017, out + 0.017], [0.055, 0.075], [z - 0.17, z + 0.17]);
        for (const along of [-0.11, 0.11])
            put(new CylinderGeometry(0.035, 0.035, 0.024, 10).rotateZ(Math.PI / 2), dark, [
                out,
                0.035,
                z + along,
            ]);
    }
}

export function addOswalds(pieces: Pieces): void {
    const { x, z, turn } = STATION;
    const put = pieces.group(x, z, 1, { turn });
    addGas(pieces);
    addMotorCar(put);
    addShop(put);
    addCanopy(put);
    addPumps(put);
    addBooth(pieces.group(0, 0));
}

const onStation = (spots: readonly (readonly [number, number])[]) => placed(STATION, spots);

export const oswaldsFootprints = (): readonly Flat[] => [
    onStation([
        [-0.31, SHOP.back],
        [0.31, SHOP.back],
        [0.31, SHOP.front + 0.02],
        [-0.31, SHOP.front + 0.02],
    ]),
    ...[...POSTS, ...PUMPS].map((spot) => {
        const [x = 0, z = 0] = onStation([spot]);
        return circle(x, z, 0.04);
    }),
    circle(BOOTH.x, BOOTH.z, BOOTH.radius + 0.01),
    onStation([
        [CAR[0] - 0.08, CAR[1] - 0.18],
        [CAR[0] + 0.08, CAR[1] - 0.18],
        [CAR[0] + 0.08, CAR[1] + 0.19],
        [CAR[0] - 0.08, CAR[1] + 0.19],
    ]),
];
export const oswaldsRoofs = (): readonly Flat[] => [
    onStation([
        [-HALF, -0.25],
        [HALF, -0.25],
        [HALF, 0.2],
        [-HALF, 0.2],
    ]),
    circle(BOOTH.x, BOOTH.z, BOOTH.radius + 0.07),
];
