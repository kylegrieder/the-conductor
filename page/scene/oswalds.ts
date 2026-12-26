import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { CREAM, TILE } from './buena-fronts';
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
    for (const [x, z] of POSTS) {
        put(new CylinderGeometry(0.018, 0.022, UNDER, 7), RED, [x, UNDER / 2, z]);
        put(new BoxGeometry(0.09, 0.05, 0.04), RED, [x, TOP + 0.03, 0.17]);
    }
    // A wavy red board stands for its name in script
    for (let i = 0; i < 7; i++) {
        const y = TOP + 0.035 + (i % 2) * 0.008 + (i === 0 ? 0.02 : 0);
        put(
            new BoxGeometry(0.05, i ? 0.05 : 0.1, 0.014),
            RED,
            [(i - 3) * 0.062, y, 0.17],
            (bit) => {
                bit.rotation.z = -0.35;
            },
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
        [0.11, UNDER, 0.74],
        [0.085, 0.74, 0.8],
        [0.055, 0.8, 0.84],
    ] as const;
    for (const [half, from, to] of steps) {
        const at = [0.18, (from + to) / 2, -0.15] as const;
        put(new BoxGeometry(half * 2, to - from, half * 1.6), '#efe6cc', at);
    }
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.05, 0.2, 0.01), RED, [0.18, 0.62, -0.15 + side * 0.092]);
    }
}

function addPumps(put: Put): void {
    for (const [x, z] of PUMPS) {
        put(new BoxGeometry(0.05, 0.13, 0.045), RED, [x, 0.065, z]);
        put(new CylinderGeometry(0.017, 0.017, 0.09, 7), '#dfe8e6', [x, 0.17, z]);
        put(new CylinderGeometry(0.024, 0.024, 0.02, 7), RED, [x, 0.222, z]);
    }
}

// The little round tiled booth where the trolley starts.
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

export function addOswalds(pieces: Pieces): void {
    const { x, z, turn } = STATION;
    const put = pieces.group(x, z, 1, { turn });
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
