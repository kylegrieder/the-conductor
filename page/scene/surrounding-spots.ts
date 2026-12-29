import type { Flat, ResortMap, Surroundings } from '../map/types';
import { PAINTED } from './materials';
import { contains, extent, points, segments, type Ring } from './outline';

// The painted ground fades away towards its edges, so other ground has to begin where it does.
const FADE = 0.055;
export const FULLY_PAINTED = {
    x0: PAINTED.x + PAINTED.width * FADE,
    x1: PAINTED.x + PAINTED.width * (1 - FADE),
    z0: PAINTED.z + PAINTED.depth * FADE,
    z1: PAINTED.z + PAINTED.depth * (1 - FADE),
} as const;

// The hotels, parking structures and shops drawn by hand, where nothing from the map may grow.
const BUILT: readonly Flat[] = [
    [-84.4, -78.4, -48.9, -78.4, -48.9, -59, -84.4, -59],
    [-83.4, -59.6, -56.8, -59.6, -56.8, -42.1, -83.4, -42.1],
    [-57.4, -48.3, -53.4, -48.3, -53.4, -41.8, -57.4, -41.8],
    [-54.3, -59.7, -50.8, -59.7, -52, -56.8, -54.3, -56.8],
    [-84.4, -11.2, -77.2, -11.2, -77.2, 8.2, -84.4, 8.2],
    [-77.6, -4.1, -69, -4.1, -69, 1.1, -77.6, 1.1],
    [-68.3, 1.9, -65.7, 1.9, -65.7, 10.4, -68.3, 10.4],
    [-77.5, 15.6, -67.8, 15.6, -67.8, 18.9, -77.5, 18.9],
    [-83.6, 12.7, -76.1, 12.7, -76.1, 16.1, -83.6, 16.1],
    [-80, 8.2, -76.4, 8.2, -76.4, 13, -80, 13],
    [-71.4, 6.6, -68.8, 6.6, -68.8, 9.4, -71.4, 9.4],
    [-61.6, 26, -47.7, 26, -47.7, 39.3, -61.6, 39.3],
    [-60.9, 3.5, -57.4, 3.5, -57.4, 9.6, -60.9, 9.6],
    [-54.1, 2.4, -50.3, 2.4, -50.3, 9.5, -54.1, 9.5],
    [-55.9, -7, -50.6, -7, -50.6, -0.3, -55.9, -0.3],
    [-57.8, 8.4, -53.6, 8.4, -53.6, 12.2, -57.8, 12.2],
    [-60.8, 9.4, -57.2, 9.4, -57.2, 12.2, -60.8, 12.2],
    [-57.3, 2, -53.9, 2, -53.9, 8.4, -57.3, 8.4],
    // The footbridge from the structures, and the bend that leads down from it
    [
        -56.5, -42, -55.3, -42, -55.2, -37, -54, -36.4, -52.4, -36, -51.4, -35, -51, -33.5, -51,
        -28.7, -52.1, -28.7, -52.1, -34, -53, -35.2, -55.4, -35.8, -56.5, -37,
    ],
    // The trading post's pool, and the palms beside its water
    [-55.5, -0.4, -54.3, -0.4, -54.3, 0.45, -55.5, 0.45],
    [-56.6, -6.1, -55.8, -6.1, -55.8, -4.6, -56.6, -4.6],
];

export interface SurroundingTree {
    readonly kind: 'round' | 'palm';
    readonly x: number;
    readonly z: number;
    readonly young?: true;
}

interface Solid {
    readonly corners: Ring;
    readonly box: ReturnType<typeof extent>;
}
const solidOf = (outline: Flat): Solid => {
    const corners = points(outline);
    return { corners, box: extent(corners) };
};

export function nearSegment(
    [a, b]: ReturnType<typeof segments>[number],
    x: number,
    z: number,
    reach: number,
): boolean {
    const [dx, dz] = [b.x - a.x, b.y - a.y];
    const share = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
    const t = Math.min(Math.max(share, 0), 1);
    return Math.hypot(a.x + dx * t - x, a.y + dz * t - z) < reach;
}

const nearLine = (line: Flat, x: number, z: number, reach: number): boolean =>
    segments(line).some((segment) => nearSegment(segment, x, z, reach));

// The lot whose rows have tall palms, and the one whose trees are still saplings.
const [PALM_LOT, YOUNG_LOT] = [
    [-55, 16],
    [-57, -20],
] as const;

// Tall fan palms line the avenues, and other trees stand everywhere else.
function plant({
    surroundings,
    streets,
}: Pick<ResortMap, 'surroundings' | 'streets'>): readonly SurroundingTree[] {
    const { buildings, tramway, trees } = surroundings;
    const solids = [...buildings.map(({ outline }) => outline), ...BUILT].map(solidOf);
    const avenues = streets.filter(({ kind }) => kind === 'avenue');
    const lotAt = (x: number, z: number): Ring =>
        surroundings.parking.map(points).find((lot) => contains(lot, x, z)) ?? [];
    const [palms, saplings] = [lotAt(...PALM_LOT), lotAt(...YOUNG_LOT)];
    return points(trees).flatMap(({ x, y: z }): SurroundingTree[] => {
        const inside = solids.some(
            ({ corners, box: { x0, x1, z0, z1 } }) =>
                x >= x0 && x <= x1 && z >= z0 && z <= z1 && contains(corners, x, z),
        );
        if (inside || nearLine(tramway, x, z, 0.45)) return [];
        const lined = avenues.some(({ line }) => nearLine(line, x, z, 1.6));
        if (lined || contains(palms, x, z)) return [{ kind: 'palm', x, z }];
        return [{ kind: 'round', x, z, ...(contains(saplings, x, z) && { young: true }) }];
    });
}

const planted = new WeakMap<Surroundings, readonly SurroundingTree[]>();

// The trees and the parked cars ask about the same map, which takes a while to go through.
export function surroundingTrees(
    map: Pick<ResortMap, 'surroundings' | 'streets'>,
): readonly SurroundingTree[] {
    const known = planted.get(map.surroundings) ?? plant(map);
    planted.set(map.surroundings, known);
    return known;
}
