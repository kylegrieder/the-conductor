import { CylinderGeometry, RingGeometry, SphereGeometry, type BufferGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox, type Span } from './boxes';
import { grown, placed, points } from './outline';
import { above, DECK as FLOOR } from './pier-level';
import type { Pieces, Put } from './pieces';
import { band, prism, slopes } from './shapes';
import { addTimber } from './timber';

const [PLASTER, TEAL, SKY] = ['#ece8dc', '#2f94a6', '#4a9fd4'];
const [RED, GOLD, BULB] = ['#c9282f', '#f0b429', '#ffe0a8'];
const GLASS = '#33505c';
const ROOF = '#a9aba6';

// Knick's Knacks, with more corners along its straight front to keep its middle well inside it.
const STORE = [
    [-16.1, 41.4],
    [-15.8, 41.4],
    [-15.5, 41.1],
    [-15.5, 41],
    [-15.1, 41],
    [-15.1, 42.1],
    [-14.9, 42.3],
    [-13.9, 42.7],
    [-14.2, 43.5],
    [-14.7, 43.38],
    [-15.15, 43.25],
    [-15.6, 43.12],
    [-16, 43],
    [-16.1, 41.7],
] as const;
const STORE_TOP = above(5.1);
const inset = (by: number) => points(grown(STORE.flat(), -by)).map(({ x, y }) => [x, y] as const);

const FRONT = { x: -15.1, z: 43.26, turn: -0.279 } as const;
const HALF_FRONT = 0.92;
// The two doors, under round awnings.
const DOORS = [-0.65, 0.13];
const DOOR = { half: 0.15, spring: above(2.2) } as const;

// A round awning over a door, whose far half is out of sight inside the wall.
const awning = (radius: number): BufferGeometry =>
    new SphereGeometry(radius, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.05, 0.75);

function addDoor(put: Put, x: number): void {
    const { half, spring } = DOOR;
    addBox(put, GLASS, [x - half, x + half], [FLOOR, spring], [-0.02, 0.012]);
    addBox(put, '#7a3a28', [x - 0.012, x + 0.012], [FLOOR, spring], [0, 0.018]);
    put(new RingGeometry(half, half + 0.06, 12, 1, 0, Math.PI), TEAL, [x, spring, 0.014]);
    const bulbs = new RingGeometry(half + 0.055, half + 0.068, 12, 1, 0, Math.PI);
    put(bulbs, BULB, [x, spring, 0.018], undefined, WALL.neon);
    put(awning(half), RED, [x, spring - 0.01, 0]);
}

// The stretches of the front between the doors, whose surrounds reach a little past them.
const wallSpans = (past: number): readonly Span[] => {
    const edges = DOORS.flatMap((x) => [x - DOOR.half - past, x + DOOR.half + past]);
    const stops = [-HALF_FRONT, ...edges, HALF_FRONT];
    return stops.flatMap((from, i) => (i % 2 ? [] : [[from, stops[i + 1] ?? from] as const]));
};

// The window that juts out between the doors, under a blue tin roof.
function addBayWindow(pieces: Pieces, put: Put): void {
    const x = (DOORS[0] ?? 0) / 2 + (DOORS[1] ?? 0) / 2;
    addBox(put, PLASTER, [x - 0.1, x + 0.1], [FLOOR, above(0.8)], [0, 0.065]);
    addBox(put, '#7a3a28', [x - 0.1, x + 0.1], [above(0.8), above(2)], [0, 0.06]);
    addBox(put, GLASS, [x - 0.085, x + 0.085], [above(0.9), above(1.9)], [0, 0.066]);
    put(slopes(0.27, 0.075, 0.18, 0.55), '#3a9fda', [x, above(2.35), 0.015]);
    addBox(put, '#23788c', [x - 0.21, x + 0.21], [above(3.15), above(3.95)], [0, 0.03]);
    for (const y of [3.12, 3.98])
        addBox(
            put,
            BULB,
            [x - 0.2, x + 0.2],
            [above(y - 0.05), above(y + 0.05)],
            [0.02, 0.036],
            WALL.neon,
        );
    addWords(pieces, { ...FRONT, across: x, out: 0.034 }, 'KNICKS KNACKS', {
        gap: 0.031,
        base: above(3.4),
        colour: GOLD,
        glow: true,
        height: 0.036,
        flat: true,
    });
}

function addStoreFront(pieces: Pieces): void {
    const put = pieces.group(FRONT.x, FRONT.z, 1, { turn: FRONT.turn });
    const across: Span = [-HALF_FRONT, HALF_FRONT];
    DOORS.forEach((x) => addDoor(put, x));
    for (const span of wallSpans(0.06))
        addBox(put, TEAL, span, [above(2.05), above(2.55)], [0, 0.012]);
    for (const span of wallSpans(0.005)) addBox(put, SKY, span, [FLOOR, above(0.3)], [0, 0.014]);
    addBox(put, '#7a3a30', across, [above(4.3), above(4.6)], [0, 0.01]);
    addBox(put, '#f6f3ea', across, [above(4.75), above(5.05)], [0, 0.028]);
    addBox(put, BULB, across, [above(4.66), above(4.74)], [0, 0.024], WALL.neon);
    addBayWindow(pieces, put);
}

// The white screen round the machines on the store's roof.
function addMachines(pieces: Pieces): void {
    const put = pieces.group(-14.38, 42.97, 1, { turn: -0.33 });
    addBox(put, '#e6e2d8', [-0.19, 0.19], [STORE_TOP - 0.02, STORE_TOP + 0.035], [-0.3, 0.3]);
    addBox(put, '#5f5e5a', [-0.165, 0.165], [STORE_TOP, STORE_TOP + 0.037], [-0.275, 0.275]);
    addBox(put, '#d6d3c8', [-0.09, 0.05], [STORE_TOP, STORE_TOP + 0.06], [-0.2, 0.18]);
}

function addStore(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    put(prism(STORE, [0, STORE_TOP - 0.03]), PLASTER, [0, 0, 0]);
    put(prism(inset(-0.02), [STORE_TOP - 0.03, STORE_TOP]), SKY, [0, 0, 0]);
    put(prism(inset(0.03), [STORE_TOP - 0.02, STORE_TOP + 0.004]), ROOF, [0, 0, 0]);
    // The awnings over the doors on the way in to the pier
    for (const [x, z] of [
        [-16.08, 41.78],
        [-16.04, 42.58],
    ] as const)
        put(awning(0.11), RED, [x, above(2.1), z]);
    // The gate of dark boards between the store and the ice cream stand
    addTimber(put, '#4b3027', [-14.22, above(1.2), 43.46], [-13.96, above(1.2), 43.52], 0.02, 0.29);
    addStoreFront(pieces);
    addMachines(pieces);
}

// The store's sign on the onion tower at its corner, over a snow globe with a snowman in it.
const TOWER_SIGN = { x: -15.98, z: 41, turn: -2.3 } as const;
function addTowerSign(pieces: Pieces): void {
    const put = pieces.group(TOWER_SIGN.x, TOWER_SIGN.z, 1, { turn: TOWER_SIGN.turn });
    addBox(put, '#23788c', [-0.26, 0.26], [0.76, 0.87], [0.39, 0.42]);
    for (const y of [0.755, 0.875])
        addBox(put, BULB, [-0.25, 0.25], [y - 0.006, y + 0.006], [0.4, 0.428], WALL.neon);
    addWords(pieces, { ...TOWER_SIGN, out: 0.424 }, 'KNICKS KNACKS', {
        gap: 0.038,
        base: 0.792,
        colour: GOLD,
        glow: true,
        height: 0.046,
        flat: true,
    });
    put(new CylinderGeometry(0.08, 0.09, 0.04, 10), '#efe3c4', [0, 0.6, 0.44]);
    put(new CylinderGeometry(0.075, 0.075, 0.02, 10), '#f7fafc', [0, 0.625, 0.44]);
    put(awning(0.085).scale(1, 1.15, 1.2), '#a9cfe2', [0, 0.625, 0.41]);
    for (const [y, size] of [
        [0.645, 0.026],
        [0.682, 0.018],
    ] as const)
        put(new SphereGeometry(size, 6, 5), '#ffffff', [0, y, 0.49]);
}

const STAND = { x: -13.6, z: 43.5, turn: -Math.PI / 4 } as const;
const [STAND_HALF, STAND_FRONT, STAND_BACK] = [0.28, 0.283, -0.25];
const STAND_TOP = above(4.2);
const [FROST, YELLOW, ICE] = ['#7fbfd4', '#f5bd2e', '#e4f1f8'];

// Yellow and white stripes, with snow along the wall and icicles along the edge.
function addStripedAwning(put: Put): void {
    const [low, high] = [above(2), above(2.6)];
    const [back, out] = [STAND_FRONT, STAND_FRONT + 0.14];
    const count = 11;
    const wide = (STAND_HALF * 2 - 0.02) / count;
    for (let i = 0; i < count; i++) {
        const [a, b] = [0, 1].map((side) => (i + side - count / 2) * wide) as [number, number];
        const colour = i % 2 ? '#fbf8ee' : YELLOW;
        const [near, far] = [
            [
                [a, low, out],
                [b, low, out],
            ],
            [
                [a, high, back],
                [b, high, back],
            ],
        ] as const;
        put(band(near, far), colour, [0, 0, 0]);
        const drop = 0.028 + (i % 3) * 0.009;
        const hem = [
            [a, low - drop, out],
            [b, low - drop, out],
        ];
        put(band(hem, near), i % 2 ? YELLOW : '#fbf8ee', [0, 0, 0]);
    }
    const middle = STAND_HALF - 0.02;
    addBox(put, ICE, [-middle, middle], [low - 0.012, low + 0.014], [out - 0.03, out + 0.006]);
    addBox(put, ICE, [-middle, middle], [high - 0.012, high + 0.02], [back, back + 0.035]);
}

// The Abominable Snowman, holding out a tray of yellow snow cones over the wall.
function addYeti(put: Put): void {
    const z = STAND_FRONT + 0.02;
    const blob = (size: number, [wide, tall]: readonly [number, number]) =>
        new SphereGeometry(size, 8, 5).scale(wide, tall, 0.45);
    const [FUR, SHADE, SKIN] = ['#cfe6f0', '#a9cede', '#6d7a8a'];
    put(blob(0.08, [1.1, 1]), FUR, [-0.17, above(3.15), z]);
    put(blob(0.062, [1.05, 1.1]), FUR, [-0.18, above(4.05), z + 0.008]);
    put(blob(0.04, [1.05, 1]), SKIN, [-0.178, above(4.02), z + 0.028]);
    put(blob(0.02, [1.4, 0.7]), '#fdfcf8', [-0.178, above(3.84), z + 0.043]);
    for (const side of [-0.015, 0.015])
        put(blob(0.011, [1, 1.2]), '#fdfcf8', [-0.178 + side, above(4.2), z + 0.043]);
    put(blob(0.042, [1.9, 0.8]), SHADE, [-0.1, above(3.65), z + 0.01], (arm) => {
        arm.rotation.z = 0.75;
    });
    put(blob(0.04, [1.9, 0.75]), SHADE, [-0.15, above(2.95), z + 0.02]);
    put(blob(0.024, [1.2, 0.9]), SKIN, [-0.035, above(4.2), z + 0.015]);
    addBox(put, '#8a3326', [-0.045, 0.075], [above(4.36), above(4.44)], [z - 0.02, z + 0.04]);
    for (const x of [-0.02, 0.015, 0.05])
        put(new SphereGeometry(0.021, 6, 4), '#f7d94a', [x, above(4.56), z + 0.01]);
}

function addStandSign(pieces: Pieces): void {
    const words = (text: string, base: number, look: { colour: string; gap: number }) =>
        addWords(pieces, { ...STAND, across: 0.095, out: STAND_FRONT + 0.008 }, text, {
            ...look,
            base,
            flat: true,
        });
    words('ADORABLE', above(3.72), { colour: '#1f3f74', gap: 0.03 });
    words('SNOWMAN', above(3.38), { colour: '#c4e0ea', gap: 0.024 });
    words('FROSTED TREATS', above(2.98), { colour: '#ffffff', gap: 0.0225 });
}

// The ice cream stand, painted with snow between two striped poles.
function addStand(pieces: Pieces): void {
    const put = pieces.group(STAND.x, STAND.z, 1, { turn: STAND.turn });
    const across: Span = [-STAND_HALF, STAND_HALF];
    addBox(put, FROST, across, [0, STAND_TOP], [STAND_BACK, STAND_FRONT]);
    addBox(put, SKY, [-0.295, 0.295], [STAND_TOP - 0.02, STAND_TOP], [-0.265, 0.3]);
    addBox(put, ROOF, [-0.265, 0.265], [STAND_TOP - 0.01, STAND_TOP + 0.004], [-0.235, 0.265]);
    addBox(put, BULB, across, [STAND_TOP - 0.004, STAND_TOP + 0.008], [0.288, 0.303], WALL.neon);
    addBox(put, '#e9e6de', across, [FLOOR, above(0.85)], [0, STAND_FRONT + 0.006]);
    for (const x of [-0.15, 0.15])
        addBox(
            put,
            GLASS,
            [x - 0.085, x + 0.085],
            [above(1), above(1.9)],
            [0, STAND_FRONT + 0.007],
        );
    addBox(put, '#f4e6b8', [-0.045, 0.045], [above(1), above(1.9)], [0, STAND_FRONT + 0.01]);
    for (const x of across) {
        const z = STAND_FRONT + 0.004;
        const pole = new CylinderGeometry(0.02, 0.02, STAND_TOP - FLOOR, 7, 1, true);
        put(pole, '#fbf8f0', [x, (FLOOR + STAND_TOP) / 2, z]);
        for (const y of [0.1, 0.9, 1.7, 2.5, 3.3, 4.1])
            put(new CylinderGeometry(0.024, 0.024, 0.03, 7, 1, true), YELLOW, [x, above(y), z]);
    }
    addStripedAwning(put);
    addYeti(put);
    addStandSign(pieces);
}

export function addPierShops(pieces: Pieces): void {
    addStore(pieces);
    addTowerSign(pieces);
    addStand(pieces);
}

export const shopFootprints = (): readonly Flat[] => [
    STORE.flat(),
    placed(STAND, [
        [-0.3, STAND_BACK],
        [0.3, STAND_BACK],
        [0.3, 0.3],
        [-0.3, 0.3],
    ]),
    // The awnings hang as low as a guest's head
    placed(FRONT, [
        [-0.84, 0],
        [-0.46, 0],
        [-0.46, 0.13],
        [-0.84, 0.13],
    ]),
    placed(FRONT, [
        [-0.02, 0],
        [0.97, 0],
        [0.97, 0.13],
        [-0.02, 0.13],
    ]),
];
