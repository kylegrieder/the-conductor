import { CylinderGeometry, SphereGeometry } from 'three';

import { addWords } from '../scene/block-letters';
import { addBox, addPipe } from '../scene/boxes';
import { alongWall, GLASS, type Spot } from '../scene/downtown-fronts';
import { addBlockHouse } from '../scene/flat-roofs';
import { around, type Pieces } from '../scene/pieces';
import { slopes } from '../scene/shapes';

// The music club: patched brick and blue boards, behind a porch of logs on two floors.
const BLUES = { x: -38.85, z: -4.88, turn: 0.273, half: 1.1, deep: 1.85 } as const;

export function addBluesHouse(pieces: Pieces): void {
    const { x, z, turn, half, deep } = BLUES;
    const put = pieces.group(x, z, 1, { turn });
    const wall = deep - 0.6;
    addBox(put, '#9a5140', [-half, half], [0, 0.56], [-deep, wall]);
    addBox(put, '#4a76a8', [-half, half], [0.56, 1.12], [-deep, wall]);
    put(slopes(half * 2 + 0.3, 0.42, deep * 2 - 0.3, 0.35), '#4a4742', [0, 1.33, -0.3]);
    for (let i = 0; i < 6; i++) {
        const at = -half + 0.18 + i * 0.37;
        const colour = ['#c8872e', '#33505c', '#7a3e78', '#33505c', '#b8472f', '#33505c'][i];
        addBox(
            put,
            colour ?? GLASS,
            [at - 0.13, at + 0.13],
            [0.06, 0.44],
            [wall - 0.02, wall + 0.02],
        );
        addBox(put, '#d9a33c', [at - 0.1, at + 0.1], [0.66, 0.98], [wall - 0.02, wall + 0.02]);
    }
    // The porch, whose posts stand on the edge of the street
    addBox(put, '#6a4c36', [-half, half], [0.5, 0.55], [wall, deep]);
    addBox(put, '#2f62a8', [-half, half], [0.55, 0.69], [deep - 0.03, deep]);
    for (let i = 0; i <= 5; i++) {
        const at = -half + 0.05 + (i * (half * 2 - 0.1)) / 5;
        put(new CylinderGeometry(0.032, 0.038, 1.06, 6), '#a8824f', [at, 0.53, deep - 0.05]);
    }
    for (let i = 0; i < 14; i++) {
        const at = -half + (i * half * 2) / 13;
        addBox(put, '#7a5f45', [at - 0.018, at + 0.018], [1.08, 1.12], [wall, deep + 0.1]);
    }
    addBox(put, '#7a5f45', [-half - 0.06, half + 0.06], [1.04, 1.08], [deep - 0.08, deep - 0.03]);
    addBox(put, '#5a6f8c', [-half, half], [1.12, 1.22], [deep - 0.02, deep + 0.03]);
    // The music hall between it and the shops
    addBlockHouse(pieces.group(0, 0), {
        outline: [
            [-36.8, -7.15],
            [-38.3, -6.83],
            [-37.3, -3.39],
            [-37.02, -3.47],
        ],
        ...{ high: 1.2, wall: '#646a7c', roof: '#8c8880', rim: '#4a5066' },
    });
}

// The Latin nightclub: a pink palace with gold swags along its eaves.
const PALACE: readonly Spot[] = [
    [-44.5, -5.9],
    [-41.66, -5.9],
    [-41.2, -4.4],
    [-42.66, -2.25],
    [-43, -1.45],
    [-44.5, -1.45],
];
const [PINK, PLUM, GOLD] = ['#dba0a4', '#a04a72', '#e6b23e'];

function addPalaceSide(pieces: Pieces, from: Spot, to: Spot): void {
    const { put, half } = alongWall(pieces, from, to);
    const bays = Math.max(1, Math.round((half * 2) / 0.5));
    const wide = (half * 2) / bays;
    addBox(put, PLUM, [-half, half], [0, 0.42], [-0.02, 0.025]);
    addBox(put, GOLD, [-half, half], [1.16, 1.22], [-0.02, 0.07]);
    for (let i = 0; i < bays; i++) {
        const x = -half + (i + 0.5) * wide;
        const [near, far] = [x - wide * 0.3, x + wide * 0.3];
        addBox(put, '#f1e3d4', [near, far], [0.54, 0.86], [-0.02, 0.03]);
        const arch = new CylinderGeometry(wide * 0.3, wide * 0.3, 0.05, 12, 1, false, 0, Math.PI);
        put(arch.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#f1e3d4', [x, 0.86, 0.005]);
        addBox(put, GLASS, [near + 0.02, far - 0.02], [0.05, 0.34], [-0.02, 0.04]);
        const swag = [-1, -0.5, 0, 0.5, 1].map(
            (share) => [x + share * wide * 0.48, 1.06 + share * share * 0.1, 0.045] as const,
        );
        addPipe(put, GOLD, swag, 0.026, 4);
    }
}

// The corner tower: a shrine on columns below a cage of red iron.
function addPalaceTower(pieces: Pieces): void {
    const put = pieces.group(-43.25, -1.8);
    addBox(put, '#efd9c6', [-0.3, 0.3], [0, 1.24], [-0.3, 0.3]);
    addBox(put, '#f7efe0', [-0.34, 0.34], [1.24, 1.3], [-0.34, 0.34]);
    for (const x of [-0.24, 0.24])
        for (const z of [-0.24, 0.24])
            put(new CylinderGeometry(0.045, 0.05, 0.34, 8), GOLD, [x, 1.47, z]);
    put(new SphereGeometry(0.09, 8, 6).scale(1, 1.7, 1), '#f7efe0', [0, 1.45, 0]);
    addBox(put, '#f7efe0', [-0.33, 0.33], [1.64, 1.7], [-0.33, 0.33]);
    around(8, (angle) => {
        const bar = Array.from({ length: 6 }, (_, i) => {
            const up = (i / 5) * (Math.PI / 2);
            const out = 0.26 * Math.cos(up);
            return [
                Math.sin(angle) * out,
                1.7 + 0.3 * Math.sin(up),
                Math.cos(angle) * out,
            ] as const;
        });
        addPipe(put, '#b8434a', bar, 0.013, 4);
    });
    put(new SphereGeometry(0.035, 6, 5), '#b8434a', [0, 2.02, 0]);
}

export function addArriba(pieces: Pieces): void {
    addBlockHouse(pieces.group(0, 0), {
        ...{ outline: PALACE, high: 1.16, wall: PINK, roof: '#b9a99c', rim: GOLD },
    });
    PALACE.forEach((to, i) => {
        const from = PALACE[(i + 1) % PALACE.length] ?? to;
        addPalaceSide(pieces, from, to);
    });
    addPalaceTower(pieces);
    const sign = { x: -44.02, z: -1.45, turn: 0, out: 0.09 };
    const board = pieces.group(sign.x, sign.z);
    addBox(board, '#5a2450', [-0.44, 0.44], [0.92, 1.1], [0, 0.08]);
    addWords(pieces, sign, 'Y ARRIBA', {
        ...{ gap: 0.1, base: 0.95, height: 0.11, colour: '#ffd24a', glow: true },
    });
}
