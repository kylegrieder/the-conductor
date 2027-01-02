import { CylinderGeometry } from 'three';

import { FANTASYLAND_TREES } from './fantasyland-trees';
import type { Flat } from '../map/types';
import { BAYOU_TREES } from './bayou-trees';
import { POOL } from './circle-fountain';
import { FRONTIER_TREES } from './frontier-trees';
import { RESISTANCE_TREES } from './resistance-trees';
import { circle } from './outline';
import { TOMORROWLAND_TREES } from './tomorrowland-trees';
import type { Pieces } from './pieces';
import { BACKSTAGE_TREES, inTownSquare, SQUARE_TREES } from './town-square';

interface StreetTree {
    readonly kind: 'round' | 'palm';
    readonly x: number;
    readonly z: number;
    readonly size: number;
    // How high the middle of its crown is held, for people to walk below.
    readonly up?: number;
}

// Large trees that all but hide the island of the fountain from above.
const ISLAND: readonly StreetTree[] = [
    [0.35, 0.6],
    [1.2, 0.54],
    [2.05, 0.62],
    [2.95, 0.56],
    [3.8, 0.62],
    [4.7, 0.55],
    [5.5, 0.6],
].map(([angle = 0, size = 0]) => ({
    kind: 'round',
    x: POOL.x + Math.sin(angle) * 0.7,
    z: POOL.z + Math.cos(angle) * 0.7,
    size,
    up: 0.78,
}));

// Pairs of small trees on both pavements, before and behind the bridge.
const PAIRS: readonly StreetTree[] = [9.02, 10.28, 11.7].flatMap((z) =>
    [-0.29, 0.92].map((x) => ({ kind: 'round', x, z, size: 0.36, up: 0.62 }) as const),
);

// Small trees at both kerbs of Main Street, held up on trunks so that its vehicles pass below them.
const MAIN_STREET: readonly StreetTree[] = [
    ...[-16.6, -18.2, -20.1, -22.2, -24.1, -25.7].map((z) => [-0.1, z] as const),
    ...[-17, -18.9, -21.4, -22.7, -24.3, -25.5].map((z) => [0.87, z] as const),
].map(([x, z]) => ({ kind: 'round', x, z, size: 0.25, up: 0.78 }));

const PALMS: readonly StreetTree[] = [
    [-2.72, 14.05],
    [-2.15, 13.98],
    [-4.35, 15.3],
    [-1.92, 18.55],
    [-1.92, 19.2],
    [-1.92, 19.85],
    [-3.05, 18.75],
    [-2.95, 19.6],
    [0.75, 15.62],
    [2.25, 15.58],
    [3.75, 15.6],
].map(([x = 0, z = 0]) => ({ kind: 'palm', x, z, size: 0.8 }));

// Fan palms along both pavements of Hollywood Boulevard, where the aerial photographs show them.
const BOULEVARD: readonly StreetTree[] = [
    [13.24, 15.52],
    [14.76, 15.52],
    [15.9, 15.5],
    [9.53, 16.7],
    [10.6, 16.7],
    [14.15, 16.7],
    [15.64, 16.7],
].map(([x = 0, z = 0]) => ({ kind: 'palm', x, z, size: 0.85 }));

// The old shade trees of New Orleans Square, with room below them to walk and sit.
const SHADE: readonly StreetTree[] = [
    [-16.3, -26.35, 1.45],
    [-21.45, -24.2, 0.95],
    [-19.72, -24, 0.95],
    [-22.24, -26.1, 0.75],
    [-22.05, -25.15, 0.7],
    [-23.66, -26.85, 0.72],
    [-25.5, -24.17, 0.85],
    [-24.8, -21.4, 1],
].map(([x = 0, z = 0, size = 0]) => ({ kind: 'round', x, z, size, up: 0.55 + size * 0.5 }));

// Whether a plant would grow inside the crown of one of them.
export const underShadeTree = (x: number, z: number): boolean =>
    SHADE.some((tree) => Math.hypot(x - tree.x, z - tree.z) < tree.size * 0.7);

// Trees that photographs show but the map leaves out.
export const STREET_TREES: readonly StreetTree[] = [
    ...BAYOU_TREES.map(
        ([x, z, size]) => ({ kind: 'round', x, z, size, up: 0.55 + size * 0.5 }) as const,
    ),
    ...ISLAND,
    ...SHADE,
    ...PAIRS,
    ...TOMORROWLAND_TREES.map(
        ([x, z, size]) => ({ kind: 'round', x, z, size, up: 0.5 + size * 0.5 }) as const,
    ),
    ...PALMS,
    ...FRONTIER_TREES.map(
        ([x, z, size]) => ({ kind: 'round', x, z, size, up: 0.5 + size * 0.5 }) as const,
    ),
    ...BOULEVARD,
    ...RESISTANCE_TREES.map(
        ([x, z, size]) => ({ kind: 'round', x, z, size, up: 0.5 + size * 0.5 }) as const,
    ),
    ...FANTASYLAND_TREES.map(
        ([x, z, size]) => ({ kind: 'round', x, z, size, up: 0.5 + size * 0.5 }) as const,
    ),
    ...MAIN_STREET,
    ...[...SQUARE_TREES, ...BACKSTAGE_TREES].map(
        ([x, z, size]) => ({ kind: 'round', x, z, size, up: 0.36 + size * 0.42 }) as const,
    ),
];

// Whether one of them already grows where the map has a tree.
export const takenByStreetTree = (x: number, z: number): boolean =>
    Math.hypot(x - POOL.x, z - POOL.z) < 1.15 ||
    inTownSquare(x, z) ||
    STREET_TREES.some((tree) => Math.hypot(x - tree.x, z - tree.z) < 0.5);

export function addTrunks(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { x, z, size, up } of STREET_TREES) {
        if (up === undefined) continue;
        const tall = up - size * 0.45;
        const thick = Math.max(0.022, size * 0.07);
        put(new CylinderGeometry(thick * 0.64, thick, tall, 6, 1, true), '#6b5236', [
            x,
            tall / 2,
            z,
        ]);
    }
}

// The mapped oak by Frontierland, whose trunk is drawn only at Halloween.
const SEASONAL_OAK = circle(-8.6, -33.5, 0.08);

// The trunks alone, which people walk round while other things may stand below the crowns.
export const trunkFootprints = (): readonly Flat[] => [
    ...STREET_TREES.map(({ x, z, size }) => circle(x, z, Math.max(0.035, size * 0.08))),
    SEASONAL_OAK,
];
