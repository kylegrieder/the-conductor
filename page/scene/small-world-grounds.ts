import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { circle, contains, edgeDistance, points, ring } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addPlanks, addTimber, beside, spaced, type Line, type Point } from './timber';

const [KERB, SEAT, LEAF, CLIPPED] = ['#efece2', '#d8cfc0', '#3f7a3c', '#558f45'];
const HULLS = ['#d9667a', '#3f86b8', '#3fa39a', '#e0a13c'] as const;

// Where each boat floats, and which way its bow points.
export const CANAL_BOATS: readonly (readonly [x: number, z: number, turn: number])[] = [
    [12.2, -61.08, 1.27],
    [13.12, -60.68, 0.6],
    [13.24, -60.12, -0.35],
    [12.1, -59.62, -1.48],
    [11.3, -59.6, -1.5],
    [9.55, -60.02, -1.92],
    [8.6, -60.76, -2.35],
    [8.36, -61.4, 2.85],
    [9.05, -61.8, 1.6],
];

interface Shop {
    readonly x: number;
    readonly z: number;
    readonly radius: number;
}
// The round shop beside the canal, and the striped kiosk further south.
const SHOP: Shop = { x: 8.55, z: -59.5, radius: 0.52 };
const KIOSK: Shop = { x: 8.1, z: -56.9, radius: 0.32 };

const SEATS: readonly { readonly line: Line; readonly tiers: number }[] = [
    {
        line: [
            [13.3, 0, -57.42],
            [15.5, 0, -57.82],
        ],
        tiers: 2,
    },
    {
        line: [
            [10.2, 0, -59.28],
            [11.2, 0, -59.02],
        ],
        tiers: 2,
    },
];
const TIER = 0.09;

// Clipped shrubs on the lawns inside and beside the canal.
const SHRUBS: readonly (readonly [x: number, z: number, shape: 'cone' | 'balls' | 'drum'])[] = [
    [8.75, -61.3, 'balls'],
    [9.15, -61.2, 'cone'],
    [9.6, -61.3, 'drum'],
    [10, -61.12, 'balls'],
    [11.75, -60.8, 'drum'],
    [12.15, -60.55, 'cone'],
    [12.55, -60.4, 'balls'],
    [7.75, -62.35, 'cone'],
    [13.75, -61.2, 'cone'],
    [13.72, -60.75, 'balls'],
];
const UMBRELLAS = [
    [10.55, -60.28],
    [10.95, -60.1],
    [11.35, -59.95],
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

function addBoat(put: Put, hull: string): void {
    put(new BoxGeometry(0.17, 0.07, 0.38), hull, [0, 0.055, 0]);
    put(new BoxGeometry(0.13, 0.02, 0.33), '#f3efe4', [0, 0.085, 0]);
    for (const z of [-0.13, -0.045, 0.04, 0.125]) {
        put(new BoxGeometry(0.14, 0.05, 0.025), '#f7f3ea', [0, 0.115, z]);
    }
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

// A low white wall round the canal, open where a bridge crosses it.
function addBanks(put: Put, map: ResortMap): void {
    const canal = map.water.find(({ outline }) => contains(ring(outline), 11.8, -59.6));
    if (!canal) return;
    const bridges = map.bridges.map(({ outline }) => ring(outline));
    const crossed = (x: number, z: number) =>
        bridges.some((bridge) => contains(bridge, x, z) || edgeDistance(bridge, x, z) < 0.09);
    const underTower = (x: number, z: number) => x > 10.12 && x < 11.68 && z < -61;
    for (const outline of [canal.outline, ...canal.holes]) {
        const corners = points(outline).map(({ x, y }): Point => [x, 0.035, y]);
        const line = spaced([...corners, ...corners.slice(0, 1)], 0.35);
        line.forEach((to, i) => {
            const from = line[i - 1];
            if (!from) return;
            const [x, z] = [(from[0] + to[0]) / 2, (from[2] + to[2]) / 2];
            if (!crossed(x, z) && !underTower(x, z)) addTimber(put, KERB, from, to, 0.05, 0.07);
        });
    }
}

export function addSmallWorldGrounds(pieces: Pieces, map: ResortMap): void {
    const put = pieces.group(0, 0);
    addBanks(put, map);
    addSeats(put);
    CANAL_BOATS.forEach(([x, z, turn], i) => {
        addBoat(pieces.group(x, z, 1, { turn }), HULLS[i % HULLS.length] ?? HULLS[0]);
    });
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
        ...[SHOP, KIOSK].map(({ x, z, radius }) => circle(x, z, radius)),
        ...SHRUBS.map(([x, z]) => circle(x, z, 0.14)),
    ];
}

const REPLACED = [SHOP, KIOSK];
// Mapped blocks that are drawn here, or in another land's module, as what they really are.
export const drawnAsShop = (outline: Flat): boolean =>
    REPLACED.some(({ x, z }) => contains(ring(outline), x, z));
