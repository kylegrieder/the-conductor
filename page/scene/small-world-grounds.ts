import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { circle, contains, points, ring } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addDeck } from './raised-deck';
import { CANAL_BRIDGES } from './raised-ways';
import {
    addFence,
    addPlanks,
    addTimber,
    alongLine,
    beside,
    spaced,
    type Line,
    type Point,
    strip,
} from './timber';

const [KERB, SEAT, LEAF, CLIPPED] = ['#efece2', '#d8cfc0', '#3f7a3c', '#558f45'];
const [DECK, LANE, PINK] = ['#d5dbea', '#b9c6de', '#d79aa6'];
interface Shop {
    readonly x: number;
    readonly z: number;
    readonly radius: number;
}
// The round shop beside the canal, and the striped kiosk further south.
const SHOP: Shop = { x: 8.56, z: -59.44, radius: 0.62 };
const KIOSK: Shop = { x: 8.1, z: -56.9, radius: 0.32 };

const SEATS: readonly { readonly line: Line; readonly tiers: number }[] = [
    {
        line: [
            [13.3, 0, -57.42],
            [15.5, 0, -57.82],
        ],
        tiers: 2,
    },
];
const TIER = 0.09;

// The white wall round the topiary garden beside the toy shop.
const GARDEN_WALL: Line = [
    [9.62, 0.05, -59.42],
    [9.68, 0.05, -59.05],
    [9.9, 0.05, -58.78],
    [10.25, 0.05, -58.66],
    [10.6, 0.05, -58.72],
    [10.9, 0.05, -58.92],
];
// The pale blue lanes where guests queue between the canal and the mall.
const LANES: readonly Line[] = [
    [
        [11.15, 0.028, -59.22],
        [12.3, 0.028, -59.16],
    ],
    [
        [11.2, 0.028, -59.02],
        [12.36, 0.028, -58.98],
    ],
    [
        [11.25, 0.028, -58.8],
        [12.1, 0.028, -58.8],
    ],
];
// The flower beds on the canal's two islands, which paintGround fills.
export const CANAL_BEDS: readonly Flat[] = [
    [
        8.72, -61.55, 9.05, -61.6, 10.05, -61.36, 10.05, -60.98, 9.1, -60.76, 8.72, -60.84, 8.56,
        -61.15,
    ],
    [
        11.72, -60.98, 12.55, -60.78, 12.85, -60.66, 13.02, -60.4, 12.98, -60.1, 12.62, -59.9,
        12.34, -59.98, 11.75, -60.42,
    ],
];
// The yellow court west of the canal.
export const YELLOW_COURT: Flat = [7.66, -61.5, 7.98, -61.5, 8.06, -60.9, 8.3, -60.62, 7.98, -60.5];

// Clipped shrubs on the lawns inside and beside the canal.
const SHRUBS: readonly (readonly [x: number, z: number, shape: 'cone' | 'balls' | 'drum'])[] = [
    [8.75, -61.3, 'balls'],
    [9.15, -61.2, 'cone'],
    [9.6, -61.3, 'drum'],
    [10, -61.12, 'balls'],
    [12.2, -60.8, 'drum'],
    [12.74, -60.62, 'cone'],
    [12.4, -60.12, 'balls'],
    [7.75, -62.35, 'cone'],
    [13.75, -61.2, 'cone'],
    [13.72, -60.75, 'balls'],
    [10.26, -59.3, 'balls'],
    [10.16, -58.9, 'cone'],
];
const UMBRELLAS = [
    [11.02, -60.22],
    [11.2, -59.98],
    [10.86, -59.3],
    [10.65, -58.4],
    [13.05, -58.78],
    [14.3, -60.62],
] as const;

function addShrub(put: Put, shape: (typeof SHRUBS)[number][2]): void {
    put(new CylinderGeometry(0.13, 0.14, 0.05, 10), LEAF, [0, 0.025, 0]);
    if (shape === 'cone') return put(new ConeGeometry(0.11, 0.42, 8), CLIPPED, [0, 0.25, 0]);
    if (shape === 'drum') {
        put(new CylinderGeometry(0.09, 0.09, 0.16, 10), CLIPPED, [0, 0.12, 0]);
        return put(new SphereGeometry(0.1, 8, 6), LEAF, [0, 0.25, 0]);
    }
    [0.11, 0.08, 0.055].forEach((size, i) => {
        put(new SphereGeometry(size, 8, 6), i % 2 ? LEAF : CLIPPED, [0, 0.13 + i * 0.13, 0]);
    });
}

// Pleats of two shades run down the roof from a ball on top.
function addShop(
    put: Put,
    { radius }: Shop,
    colours: readonly [string, string],
    wall: string,
): void {
    const sides = 16;
    put(new CylinderGeometry(radius * 0.72, radius * 0.72, 0.3, 8), wall, [0, 0.15, 0]);
    around(8, (angle) => {
        const at = [
            Math.sin(angle) * radius * 0.93,
            0.15,
            Math.cos(angle) * radius * 0.93,
        ] as const;
        put(new CylinderGeometry(0.012, 0.012, 0.3, 5), KERB, at);
    });
    around(sides, (angle, i) => {
        const pleat = new ConeGeometry(radius, 0.28, 1, 1, true, angle, (Math.PI * 2) / sides);
        put(pleat, colours[i % 2] ?? wall, [0, 0.44, 0]);
    });
    put(new CylinderGeometry(radius, radius, 0.03, sides), colours[0], [0, 0.3, 0]);
    put(new SphereGeometry(0.04, 8, 6), '#c99a3a', [0, 0.6, 0]);
}

function addSeats(put: Put): void {
    for (const { line, tiers } of SEATS) {
        for (let tier = 0; tier < tiers; tier++) {
            const high = 0.045 * (tier + 1);
            const top = beside(line, TIER * tier).map(([x, , z]): Point => [x, high, z]);
            addPlanks(put, tier % 2 ? KERB : SEAT, top, TIER, high);
        }
    }
}

// A low white wall round the canal.
function addBanks(put: Put, map: ResortMap): void {
    const canal = map.water.find(({ outline }) => contains(ring(outline), 11.8, -59.6));
    if (!canal) return;
    const underTower = (x: number, z: number) => x > 10.12 && x < 11.68 && z < -61;
    for (const outline of [canal.outline, ...canal.holes]) {
        const corners = points(outline).map(({ x, y }): Point => [x, 0.035, y]);
        const line = spaced([...corners, ...corners.slice(0, 1)], 0.35);
        line.forEach((to, i) => {
            const from = line[i - 1];
            if (!from) return;
            const [x, z] = [(from[0] + to[0]) / 2, (from[2] + to[2]) / 2];
            if (!underTower(x, z)) addTimber(put, KERB, from, to, 0.05, 0.07);
        });
    }
}

function addQueue(put: Put): void {
    alongLine(GARDEN_WALL, (from, to) => addTimber(put, KERB, from, to, 0.05, 0.1));
    for (const lane of LANES) {
        addPlanks(put, LANE, lane, 0.15, 0.028);
        const rail = { colour: KERB, height: 0.1, gap: 0.2, thick: 0.01 };
        const beyond = beside(lane, 0.09).map(([x, , z]): Point => [x, 0, z]);
        addFence(put, beyond, rail);
    }
    const [from, to] = [LANES[2]?.[0], LANES[2]?.[1]];
    if (from && to) addPlanks(put, PINK, beside([from, to], -0.12), 0.05, 0.045);
}

export function addSmallWorldGrounds(pieces: Pieces, map: ResortMap): void {
    const put = pieces.group(0, 0);
    addBanks(put, map);
    addSeats(put);
    addQueue(put);
    for (const bridge of CANAL_BRIDGES) {
        const fence = { colour: KERB, height: 0.1, gap: 0.16, thick: 0.012 };
        addDeck(put, bridge, { deck: DECK, side: KERB, thick: 0.03, fence });
    }
    SHRUBS.forEach(([x, z, shape]) => addShrub(pieces.group(x, z), shape));
    for (const [x, z] of UMBRELLAS) {
        put(new CylinderGeometry(0.01, 0.01, 0.27, 5), KERB, [x, 0.135, z]);
        put(new ConeGeometry(0.17, 0.08, 10), '#a9c9e6', [x, 0.29, z]);
    }
    addShop(pieces.group(SHOP.x, SHOP.z), SHOP, ['#efe3c4', '#dccba3'], '#e7d9bd');
    addShop(pieces.group(KIOSK.x, KIOSK.z), KIOSK, ['#a9c9e6', '#f1efe8'], '#dfe7ea');
}

export function smallWorldFootprints(): readonly Flat[] {
    const seats = SEATS.map(({ line, tiers }) => {
        const [near, far] = [beside(line, -TIER / 2), beside(line, TIER * (tiers - 0.5))];
        return [...near, ...far.toReversed()].flatMap(([x, , z]) => [x, z]);
    });
    return [
        ...seats,
        strip(GARDEN_WALL, 0.03),
        ...[SHOP, KIOSK].map(({ x, z, radius }) => circle(x, z, radius)),
        ...SHRUBS.map(([x, z]) => circle(x, z, 0.14)),
    ];
}
