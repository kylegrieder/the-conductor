import { CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, rectangle, type Span } from './boxes';
import { flatOf } from './flat-roofs';
import type { Pieces, Put } from './pieces';

// It stands between the monorail's beam and the walk in front of it.
export const DOOR_PILE = {
    west: 13.7,
    east: 16.95,
    back: 9.94,
    front: 10.46,
    high: 1.02,
} as const;
// Two ways through it to the ride behind, open below the second row.
export const WAYS_IN = [14.5, 16.32] as const;
export const WAY_IN = { half: 0.17, high: 0.36 } as const;

const { west, east, back, front } = DOOR_PILE;
const [FRAME, CORE] = ['#8db4dc', '#4f6f9c'];
// Each door's colour, and the paler one of its two raised panels.
const PAINTS = [
    ['#e58fae', '#f3bccd'],
    ['#2fae9a', '#7fd3c3'],
    ['#4f8fd0', '#9cc3ea'],
    ['#efb64c', '#f8d78f'],
    ['#8f7cc4', '#bdb0e0'],
    ['#e98a4a', '#f5b88c'],
    ['#c987b4', '#e4b9d6'],
    ['#45b6c9', '#98dbe6'],
] as const;

const FOOT: readonly Span[] = [
    [west, WAYS_IN[0] - WAY_IN.half],
    [WAYS_IN[0] + WAY_IN.half, WAYS_IN[1] - WAY_IN.half],
    [WAYS_IN[1] + WAY_IN.half, east],
];

interface Door {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly wide: number;
    readonly tall: number;
    readonly lean: number;
    readonly paint: number;
}

// Rows from front to back, each higher than the last and none of them straight.
const ROWS = [
    { count: 11, y: 0.7, z: 10.36, tall: 0.42 },
    { count: 10, y: 0.9, z: 10.24, tall: 0.44 },
    { count: 9, y: 1.07, z: 10.12, tall: 0.46 },
] as const;

const piled: readonly Door[] = ROWS.flatMap(({ count, y, z, tall }, row) =>
    Array.from({ length: count }, (_, i): Door => {
        const roll = (i * 5 + row * 3) % 7;
        return {
            x: west + 0.17 + (i / (count - 1)) * (east - west - 0.34),
            y: y + (((i * 3 + row) % 4) - 1.5) * 0.03,
            z: z + (i % 2) * 0.03,
            wide: 0.24 + (roll % 3) * 0.02,
            tall: tall + (roll % 2) * 0.05,
            lean: (roll - 3) * 0.075,
            paint: i * 3 + row * 2,
        };
    }),
);
// The doors that stand on the ground between the ways in
const standing: readonly Door[] = FOOT.flatMap(([from, to], part) => {
    const count = Math.max(2, Math.round((to - from) / 0.27));
    const wide = (to - from) / count - 0.055;
    return Array.from({ length: count }, (_, i): Door => ({
        x: from + ((i + 0.5) / count) * (to - from),
        y: 0.215,
        z: 10.42,
        wide,
        tall: 0.38,
        lean: 0,
        paint: i * 3 + part * 4 + 1,
    }));
});

function addDoor(put: Put, { x, y, z, wide, tall, lean, paint }: Door): void {
    const [colour, pale] = PAINTS[paint % PAINTS.length] ?? PAINTS[0];
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    const part = (paintOf: string, across: Span, up: Span, along: Span) => {
        const [dx, dy] = [(across[0] + across[1]) / 2, (up[0] + up[1]) / 2];
        const turned: Put = (shape, tint, [, , depth]) =>
            put(shape, tint, [x + dx * cos - dy * sin, y + dx * sin + dy * cos, depth], (piece) => {
                piece.rotation.z = lean;
            });
        addBox(turned, paintOf, across, up, along);
    };
    const [w, t] = [wide / 2, tall / 2];
    part(FRAME, [-w - 0.02, w + 0.02], [-t - 0.02, t + 0.025], [z - 0.12, z]);
    part(colour, [-w, w], [-t, t], [z - 0.02, z + 0.014]);
    for (const up of [
        [-t * 0.8, -t * 0.12],
        [t * 0.1, t * 0.8],
    ] as const)
        for (const side of [-1, 1])
            part(pale, [side * w * 0.42 - w * 0.28, side * w * 0.42 + w * 0.28], up, [
                z,
                z + 0.022,
            ]);
    part('#f2dc7a', [w * 0.8, w * 0.94], [-0.012, 0.012], [z, z + 0.03]);
}

// A door frame round each way in, with the red lamp over it.
function addWaysIn(put: Put): void {
    const { half, high } = WAY_IN;
    for (const x of WAYS_IN) {
        for (const side of [-1, 1]) {
            const at = x + side * (half + 0.024);
            addBox(put, FRAME, [at - 0.03, at + 0.03], [0, high + 0.04], [10.2, front + 0.02]);
        }
        const over: Span = [x - half - 0.08, x + half + 0.08];
        addBox(put, FRAME, over, [high - 0.006, high + 0.09], [10.2, front + 0.025]);
        addBox(put, FRAME, [x - 0.09, x + 0.09], [high + 0.08, high + 0.13], [10.3, front + 0.02]);
        put(new SphereGeometry(0.032, 8, 6), '#d8322c', [x, high + 0.14, front]);
    }
}

// A leaning pile of closet doors, with the way in through two of them.
export function addDoorPile(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const across of FOOT) addBox(put, CORE, across, [0, 0.4], [back, 10.34]);
    addBox(put, CORE, [west, east], [WAY_IN.high, 0.72], [back, 10.28]);
    addBox(put, CORE, [west + 0.05, east - 0.05], [0.7, DOOR_PILE.high], [back, 10.08]);
    for (const door of [...standing, ...piled]) addDoor(put, door);
    addWaysIn(put);
    const disc = new CylinderGeometry(0.17, 0.17, 0.05, 20).rotateX(Math.PI / 2);
    put(disc, '#f6f4ee', [15.95, 0.98, 10.4]);
}

export const doorPileFootprints = (): readonly Flat[] =>
    FOOT.map((span) => flatOf(rectangle(span, [back - 0.01, front + 0.03])));
export const doorPileRoofs = (): readonly Flat[] => [
    flatOf(rectangle([west - 0.05, east + 0.05], [back - 0.01, front + 0.03])),
];
