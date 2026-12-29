import type { Flat } from '../map/types';
import { contains, extent, points, segments, type Ring } from '../scene/outline';
import { between, type Random } from '../scene/random';
import { isWalked, type OldPark } from './old-park';

type Spot = readonly [x: number, z: number];

const boxed = (outline: Flat) => {
    const corners = points(outline);
    return { corners, box: extent(corners) };
};
const inside = (
    { corners, box }: { corners: Ring; box: ReturnType<typeof extent> },
    x: number,
    z: number,
) => x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1 && contains(corners, x, z);

// Tells where a tree can stand: on dry land, off the ways and clear of every building.
export function roomIn(park: OldPark): (x: number, z: number, gap?: number) => boolean {
    const solid = [
        ...Object.values(park.halls).flat(),
        ...park.hotel,
        ...park.lots,
        ...park.earthLots,
        ...park.areas.filter(({ kind }) => isWalked(kind)).map(({ outline }) => outline),
    ].map(boxed);
    const water = park.water.map(({ outline, holes }) => ({
        shore: boxed(outline),
        islands: holes.map(boxed),
    }));
    const close = (line: Flat) => [...line, ...line.slice(0, 2)];
    const lines = [
        ...park.ways.map(({ line, width }) => ({ line, reach: width / 2 })),
        ...park.water.flatMap(({ outline, holes }) =>
            [outline, ...holes].map((line) => ({ line: close(line), reach: 0.05 })),
        ),
        { line: close(park.railroad), reach: 0.3 },
        { line: close(park.casey), reach: 0.2 },
        { line: close(park.autopia), reach: 0.3 },
    ].flatMap(({ line, reach }) =>
        segments(line).map(([a, b]) => ({ a, b, reach, long: a.distanceToSquared(b) || 1 })),
    );
    return (x, z, gap = 0.2) => {
        if (solid.some((each) => inside(each, x, z))) return false;
        const wet = water.some(
            ({ shore, islands }) =>
                inside(shore, x, z) && !islands.some((island) => inside(island, x, z)),
        );
        if (wet) return false;
        return !lines.some(({ a, b, reach, long }) => {
            const share = ((x - a.x) * (b.x - a.x) + (z - a.y) * (b.y - a.y)) / long;
            const along = Math.min(1, Math.max(0, share));
            const [dx, dz] = [a.x + (b.x - a.x) * along - x, a.y + (b.y - a.y) * along - z];
            return Math.hypot(dx, dz) < reach + gap;
        });
    };
}

export function scatter(outline: Flat, count: number, random: Random): readonly Spot[] {
    const { corners, box } = boxed(outline);
    return Array.from({ length: count }, (): Spot => [
        between(random, box.x0, box.x1),
        between(random, box.z0, box.z1),
    ]).filter(([x, z]) => contains(corners, x, z));
}
