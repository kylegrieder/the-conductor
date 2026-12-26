import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addDeck, addPiles, deckLine } from './raised-deck';
import { slopes } from './shapes';
import { addFence, addPlanks, addTimber, mitred, raise, type Line } from './timber';
import { ROPE_BRIDGES } from './waterfront-ways';

const [LOG, PLANK, ROPE] = ['#8a4a2a', '#a07a50', '#2e2a26'];
const [STONE, SHINGLE] = ['#9a968c', '#4e5a46'];

// Lookouts on tall bases, two of logs and one of stone.
export const LOOKOUTS = [
    { x: -24.5, z: 22.72, base: 'stone' },
    { x: -25.24, z: 24.62, base: 'logs' },
    { x: -24.3, z: 26.93, base: 'logs' },
] as const;
const HALF = 0.23;

function addLookout(pieces: Pieces, { x, z, base }: (typeof LOOKOUTS)[number]): void {
    const put = pieces.group(x, z);
    const deck = 0.56;
    const corners = [
        [-HALF, -HALF],
        [HALF, -HALF],
        [HALF, HALF],
        [-HALF, HALF],
    ] as const;
    if (base === 'stone') put(slopes(0.44, deck, 0.44, 0.82), STONE, [0, deck / 2, 0]);
    corners.forEach(([px, pz], i) => {
        if (base === 'logs') {
            const [nx, nz] = corners[(i + 1) % 4] ?? [px, pz];
            put(new CylinderGeometry(0.03, 0.035, deck, 6), LOG, [px, deck / 2, pz]);
            addTimber(put, LOG, [px, 0.04, pz], [nx, deck - 0.04, nz], 0.025);
        }
        put(new CylinderGeometry(0.018, 0.018, 0.36, 5), LOG, [px * 0.8, deck + 0.18, pz * 0.8]);
    });
    put(new BoxGeometry(0.62, 0.04, 0.62), PLANK, [0, deck, 0]);
    const rail: Line = [...corners, corners[0]].map(([px, pz]) => [
        px * 1.28,
        deck + 0.02,
        pz * 1.28,
    ]);
    addFence(put, rail, { colour: LOG, height: 0.12, bars: 2, gap: 0.6, thick: 0.02 });
    put(new BoxGeometry(0.36, 0.18, 0.36), LOG, [0, deck + 0.1, 0], undefined, WALL.logs);
    put(slopes(0.6, 0.26, 0.6, 0.08), SHINGLE, [0, deck + 0.48, 0]);
}

// A plank walk with sides of rope netting, between posts at both ends.
function addRopeBridge(put: Put, way: (typeof ROPE_BRIDGES)[number]): void {
    addDeck(put, way, { deck: PLANK, side: LOG, thick: 0.02 });
    const line = deckLine(way);
    for (const side of [1, -1]) {
        const edge = mitred(line, side * (way.width / 2 + 0.006));
        addFence(put, edge, {
            colour: ROPE,
            height: 0.13,
            bars: 2,
            gap: 0.16,
            thick: 0.007,
            braced: true,
        });
    }
    const level = line.slice(1, 3);
    for (const side of [1, -1]) {
        for (const [x, y, z] of mitred(level, side * (way.width / 2 + 0.03))) {
            put(new CylinderGeometry(0.02, 0.025, y + 0.2, 6), LOG, [x, (y + 0.2) / 2, z]);
        }
    }
    addPiles(put, way, { colour: LOG, gap: 0.5, radius: 0.016, above: -0.02 });
}

// Low decks of logs along the trail, which guests cross on the level.
const DECKS: readonly (readonly [Line, number])[] = [
    [
        [
            [-24.72, 0.045, 22.9],
            [-24.9, 0.045, 23.2],
            [-25.1, 0.045, 23.4],
        ],
        0.24,
    ],
    [
        [
            [-24.1, 0.045, 22.4],
            [-24.5, 0.045, 22.2],
            [-24.4, 0.045, 21.8],
        ],
        0.24,
    ],
    [
        [
            [-25.1, 0.045, 23.9],
            [-25.4, 0.045, 24.4],
        ],
        0.24,
    ],
    [
        [
            [-24.3, 0.045, 24.6],
            [-24, 0.045, 24.9],
        ],
        0.24,
    ],
    [
        [
            [-25.7, 0.045, 25.3],
            [-25.9, 0.045, 25.7],
        ],
        0.2,
    ],
    [
        [
            [-26.2, 0.045, 26.7],
            [-25.9, 0.045, 26.9],
            [-25.6, 0.045, 26.6],
        ],
        0.24,
    ],
    [
        [
            [-24.9, 0.045, 27],
            [-24.8, 0.045, 26.8],
        ],
        0.2,
    ],
    [
        [
            [-26.9, 0.045, 26.8],
            [-26.6, 0.045, 26.9],
        ],
        0.24,
    ],
    // The balance beam of Pine Peril
    [
        [
            [-23.8, 0.06, 24.1],
            [-23.7, 0.06, 24.4],
        ],
        0.06,
    ],
];

const GATE = { x: -21.45, z: 27.05, turn: 0.75 } as const;

// Two log posts on river stones, with a board between them, where the trail begins.
function addGate(pieces: Pieces): void {
    const put = pieces.group(GATE.x, GATE.z, 1, { turn: GATE.turn });
    for (const x of [-0.42, 0.42]) {
        put(new CylinderGeometry(0.08, 0.1, 0.2, 7), STONE, [x, 0.1, 0]);
        put(new CylinderGeometry(0.035, 0.04, 0.7, 6), '#a0582e', [x, 0.5, 0]);
    }
    put(new BoxGeometry(1.02, 0.06, 0.06), '#a0582e', [0, 0.84, 0]);
    put(new BoxGeometry(0.66, 0.16, 0.04), LOG, [0, 0.72, 0]);
    put(new BoxGeometry(0.5, 0.06, 0.06), '#e8d8b0', [0, 0.72, 0]);
}

// Rings of log seats round the camp fires.
const CAMPS = [
    [-22.75, 26.5],
    [-26.62, 27.28],
] as const;

export function addRedwoodCreek(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    LOOKOUTS.forEach((lookout) => addLookout(pieces, lookout));
    ROPE_BRIDGES.forEach((way) => addRopeBridge(put, way));
    for (const [line, width] of DECKS) addPlanks(put, PLANK, raise(line, 0.005), width, 0.045);
    addGate(pieces);
    for (const [x, z] of CAMPS) {
        around(5, (angle) => {
            const at = [x + Math.sin(angle) * 0.26, 0.03, z + Math.cos(angle) * 0.26] as const;
            put(new CylinderGeometry(0.03, 0.03, 0.2, 6).rotateZ(Math.PI / 2), LOG, at, (seat) => {
                seat.rotation.y = angle;
            });
        });
    }
}

export const redwoodFootprints = (): readonly Flat[] => [
    ...LOOKOUTS.map(({ x, z }) =>
        placed({ x, z, turn: 0 }, [
            [-0.26, -0.26],
            [0.26, -0.26],
            [0.26, 0.26],
            [-0.26, 0.26],
        ]),
    ),
    ...[-0.42, 0.42].map((side) => {
        const [x = 0, z = 0] = placed(GATE, [[side, 0]]);
        return circle(x, z, 0.1);
    }),
    ...CAMPS.map(([x, z]) => circle(x, z, 0.36)),
];
export const redwoodRoofs = (): readonly Flat[] => LOOKOUTS.map(({ x, z }) => circle(x, z, 0.44));
