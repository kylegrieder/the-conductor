import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { WALL } from '../scene/architecture';
import type { Pieces, Put } from '../scene/pieces';
import { prow, slopes, wedge } from '../scene/shapes';
import { addTimber } from '../scene/timber';
import type { Hang, Signs } from './signs';

const [LOG, DARK, SHAKE, GLASS] = ['#6f5238', '#4a3828', '#6a5a4a', '#33505c'];
const [BAMBOO, THATCH, STONE, WHITE] = ['#c2a566', '#9c8557', '#a5a29a', '#f0ead8'];

// The low road over the moat to the castle, and the plank one to the stockade.
export function addBridges(pieces: Pieces): void {
    const castle = pieces.group(0.4, -39.1);
    castle(new BoxGeometry(0.72, 0.07, 2.2), '#b4ab9f', [0, 0.05, 0]);
    const planks = pieces.group(-4.25, -33.35, 1, { turn: Math.PI / 2 });
    planks(new BoxGeometry(1.1, 0.06, 1.5), '#8f7250', [0, 0.05, 0]);
    for (const side of [-1, 1]) {
        castle(new BoxGeometry(0.1, 0.2, 2.2), STONE, [side * 0.38, 0.1, 0]);
        for (let i = 0; i < 8; i++)
            castle(new BoxGeometry(0.12, 0.06, 0.12), '#bcb9b1', [side * 0.38, 0.22, i * 0.28 - 1]);
        planks(new BoxGeometry(0.03, 0.03, 1.5), LOG, [side * 0.54, 0.24, 0]);
        for (const z of [-0.7, -0.23, 0.23, 0.7])
            planks(new BoxGeometry(0.03, 0.24, 0.03), LOG, [side * 0.54, 0.13, z]);
    }
}

// The arched sign between two poles, crossed tusks over it, and a thatched prow to its right.
export function addJungleGate(put: Put, hang: Hang): void {
    for (const x of [-0.72, 0.72]) {
        put(new CylinderGeometry(0.03, 0.04, 1.05, 6), DARK, [x, 0.52, 0]);
        put(new CylinderGeometry(0.02, 0.024, 0.8, 6), BAMBOO, [x + 0.08, 0.4, 0.03]);
    }
    for (let i = 0; i < 9; i++) {
        const share = i / 8 - 0.5;
        put(
            new BoxGeometry(0.18, 0.17, 0.04),
            i % 2 ? BAMBOO : '#b3945a',
            [share * 1.36, 0.94 - share * share * 0.6, 0.02],
            (board) => (board.rotation.z = -share * 1.1),
        );
    }
    [...'ADVENTURELAND'].forEach((letter, i) => {
        const share = i / 12 - 0.5;
        const at = [share * 1.2, 0.94 - (share * 1.2) ** 2 * 0.32, 0.043] as const;
        hang(letter, { board: BAMBOO, ink: DARK, face: 'plain' }, [0.1, 0.13], at, (sign) => {
            sign.rotation.z = -share * 0.95;
        });
    });
    for (const side of [-1, 1])
        addTimber(put, WHITE, [side * 0.14, 1, 0.02], [side * -0.16, 1.36, 0.02], 0.016);
    put(new SphereGeometry(0.05, 7, 6), DARK, [0, 1.16, 0.03]);
    put(new BoxGeometry(0.5, 0.3, 0.45), LOG, [1.06, 0.15, -0.1], undefined, WALL.planks);
    put(prow(0.64, 0.5, 0.62, 1.5), THATCH, [1.06, 0.3, -0.1]);
}

interface Shop {
    readonly x: number;
    readonly z?: number;
    readonly wide: number;
    readonly high: number;
    readonly wall: string;
    readonly sign: string;
    readonly words?: string;
}
// False fronts along the street from the arcade of logs down to the river.
const SHOPS: readonly Shop[] = [
    {
        x: -7.84,
        z: -33.42,
        wide: 0.42,
        high: 1.12,
        wall: '#b9b9b4',
        sign: '#cfcdc4',
        words: 'PENDLETON',
    },
    { x: -10.55, wide: 0.75, high: 0.98, wall: '#8fa9ac', sign: '#d9c48c' },
    { x: -11.3, wide: 0.7, high: 1.1, wall: '#d8cfae', sign: '#7a3a2c' },
    { x: -12, wide: 0.66, high: 0.9, wall: '#7d8f7a', sign: '#e6d6a4' },
];

function addShop(
    put: Put,
    hang: Hang,
    { wide, high, wall, sign, words }: Omit<Shop, 'x' | 'z'>,
): void {
    put(new BoxGeometry(wide, high, 0.5), wall, [0, high / 2, -0.25], undefined, WALL.victorian);
    put(new BoxGeometry(wide * 1.04, 0.06, 0.09), WHITE, [0, high, 0.01]);
    put(new BoxGeometry(wide * 0.8, 0.28, 0.02), GLASS, [0, 0.17, 0.012]);
    put(new BoxGeometry(wide * 0.86, 0.12, 0.03), sign, [0, high - 0.13, 0.02]);
    if (words) {
        const look = { board: sign, ink: '#2c2a2a', face: 'slab' } as const;
        hang(words, look, [wide * 0.84, 0.1], [0, high - 0.13, 0.04]);
    }
    put(new BoxGeometry(wide, 0.025, 0.34), SHAKE, [0, 0.42, 0.18], (porch) => {
        porch.rotation.x = 0.2;
    });
    for (const x of [-wide / 2 + 0.03, wide / 2 - 0.03])
        put(new BoxGeometry(0.025, 0.4, 0.025), WHITE, [x, 0.2, 0.33]);
}

// Davy Crockett's arcade, a log house with a broad porch, just inside the stockade.
function addArcade(put: Put, hang: Hang): void {
    put(new BoxGeometry(0.72, 0.62, 1), LOG, [0, 0.31, -0.4], undefined, WALL.logs);
    put(wedge(0.86, 0.36, 1.2), SHAKE, [0, 0.62, -0.4]);
    put(new BoxGeometry(0.84, 0.03, 0.44), SHAKE, [0, 0.52, 0.3], (porch) => {
        porch.rotation.x = 0.24;
    });
    put(new BoxGeometry(0.46, 0.18, 0.03), '#a9926a', [0.05, 0.75, 0.5]);
    const look = { board: '#a9926a', ink: DARK, face: 'slab' } as const;
    hang('DAVY CROCKETT\nARCADE', look, [0.44, 0.16], [0.05, 0.75, 0.52]);
    for (const x of [-0.38, -0.13, 0.13, 0.38])
        put(new CylinderGeometry(0.025, 0.028, 0.46, 6), DARK, [x, 0.23, 0.48]);
}

export function addFrontierStreet(pieces: Pieces, signs: Signs): void {
    const south = { turn: Math.PI };
    for (const { x, z = -33.14, ...shop } of SHOPS)
        addShop(pieces.group(x, z, 1, south), signs.group(x, z, south), shop);
    addArcade(pieces.group(-7.42, -32, 1, south), signs.group(-7.42, -32, south));
}

// The bazaar opposite the boats, with a cream arch for a sign and roofs of tile and thatch.
export function addBazaar(put: Put): void {
    put(new BoxGeometry(1.7, 0.6, 0.5), '#cdb58a', [0, 0.3, -0.2], undefined, WALL.planks);
    put(new BoxGeometry(0.8, 0.34, 0.03), WHITE, [0, 0.62, 0.08]);
    put(
        new CylinderGeometry(0.4, 0.4, 0.03, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2),
        WHITE,
        [0, 0.78, 0.08],
        (arch) => (arch.rotation.z = Math.PI / 2),
    );
    put(new BoxGeometry(0.6, 0.09, 0.03), '#8a3a2c', [0, 0.72, 0.1]);
    put(new BoxGeometry(1.5, 0.3, 0.02), DARK, [0, 0.18, 0.06]);
    for (const x of [-0.68, 0.68]) {
        put(slopes(0.72, 0.34, 0.8, 0.12), x < 0 ? '#9a5a44' : THATCH, [x, 0.78, -0.2]);
        put(new ConeGeometry(0.03, 0.14, 5), DARK, [x, 1, -0.2]);
    }
    for (let i = 0; i < 5; i++)
        put(
            new BoxGeometry(0.36, 0.02, 0.36),
            ['#b5523c', '#d9b45a', '#5f8a6a'][i % 3] ?? THATCH,
            [i * 0.36 - 0.72, 0.42, 0.2],
            (cloth) => (cloth.rotation.x = 0.35),
        );
}
