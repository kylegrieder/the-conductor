import { describe, expect, it } from 'vitest';

import { unpackQueues } from '../page/map/packed-queues';
import packed from '../page/map/queues.json';
import { buildingMesh } from '../page/scene/building-mesh';
import { landFootprints } from '../page/scene/land-footprints';
import { addMallGardens, mallFootprints, mallRoofs } from '../page/scene/mall-gardens';
import { trackFootprints, trackSpots } from '../page/scene/matterhorn-track';
import { monorailCurve } from '../page/scene/monorail-line';
import { contains, edgeDistance, points, segments } from '../page/scene/outline';
import { MALL_TREES, plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { insideAny } from './sweep';

const parts = partsOf(addMallGardens);
const over = (x: number, z: number) =>
    Math.max(
        0,
        ...parts
            .filter(({ box }) => {
                const { min, max } = box;
                return x > min.x && x < max.x && z > min.z && z < max.z;
            })
            .map(({ box }) => box.max.y),
    );

describe('the gardens between the canal boat ride and the Matterhorn', () => {
    it('has the long shelter over the landing, the stalls and the chalet of the bobsleds', () => {
        const places = [
            [12.55, -53.6],
            [12.7, -51.2],
            [10.97, -56],
            [10.92, -54.78],
            [8.52, -52.05],
            [11.8, -51.84],
            [10.15, -51],
            [10.25, -48.05],
            [11.95, -48.08],
            [11.08, -48.35],
        ] as const;
        expect(places.filter(([x, z]) => over(x, z) < 0.35)).toEqual([]);
    });

    it('has nothing floating and no planes that flicker', () => {
        expect(floating(parts).map(({ colour, box }) => [colour, box.min])).toEqual([]);
        expect(flickering(parts, 0.0004)).toEqual([]);
    });

    it('draws none of the plain blocks that the map holds for them', () => {
        const { positions } = buildingMesh(RESORT, createRandom(1));
        const near = ([x, z]: readonly [number, number]) =>
            Array.from({ length: positions.length / 3 }, (_, i) => i * 3).filter(
                (i) => Math.hypot((positions[i] ?? 0) - x, (positions[i + 2] ?? 0) - z) < 0.45,
            ).length;
        const huts = [
            [11.8, -51.84],
            [8.52, -52.05],
            [10.92, -54.78],
            [10.97, -56],
        ] as const;
        expect(huts.map(near)).toEqual([0, 0, 0, 0]);
    });

    it('leaves the mall and the walks open', () => {
        const solid = insideAny(landFootprints(RESORT));
        const walked = RESORT.paths
            .flatMap(segments)
            .flatMap(([a, b]) => [0, 0.25, 0.5, 0.75].map((share) => a.clone().lerp(b, share)))
            .filter(({ x, y }) => x > 8 && x < 14.5 && y > -57.3 && y < -47);
        expect(walked.length).toBeGreaterThan(40);
        expect(walked.filter(({ x, y }) => solid(x, y))).toEqual([]);
        expect(mallFootprints().every((outline) => outline.length > 6)).toBe(true);
    });

    it('lets no guest walk through its walls, posts and platforms, or over the low track', () => {
        const solid = insideAny(landFootprints(RESORT));
        const places = [
            [13.5, -47.13],
            [13.69, -47.05],
            [13.4, -47.38],
            [9.64, -47.95],
            [10.38, -48.24],
            [11.16, -49.69],
            [10.35, -58.68],
            [10.62, -58.73],
            [6.81, -44.95],
            [6.87, -45.2],
            [7.95, -46.18],
            [8.03, -45.96],
        ] as const;
        const near = ([x, z]: readonly [number, number]) =>
            [-0.03, 0, 0.03].some((dx) => [-0.03, 0, 0.03].some((dz) => solid(x + dx, z + dz)));
        expect(places.filter((place) => !near(place))).toEqual([]);
    });

    it('leaves no queue standing on the low track of the bobsleds', () => {
        const tracks = insideAny(trackFootprints());
        const lines = [...unpackQueues(packed).values()].flat();
        expect(lines.length).toBeGreaterThan(1000);
        expect(lines.filter(([x, z]) => tracks(x, z))).toEqual([]);
    });

    it('stands clear of the bobsleds and the monorail', () => {
        const curve = monorailCurve(RESORT);
        const steps = Math.ceil(curve.getLength() / 0.1);
        const trains = [
            ...trackSpots().flatMap((spots) => spots.map(({ at }) => ({ at, half: 0.09 }))),
            ...curve.getSpacedPoints(steps).map((at) => ({ at, half: 0.14 })),
        ].filter(({ at }) => at.x > 7 && at.x < 15 && at.z > -58 && at.z < -46.5);
        const struck = trains.filter(({ at, half }) =>
            parts.some(({ corners }) =>
                corners.some(
                    ({ x, y, z }) =>
                        Math.hypot(x - at.x, z - at.z) < half && y > at.y && y < at.y + 0.3,
                ),
            ),
        );
        expect(struck.map(({ at }) => at.toArray())).toEqual([]);
    });

    const growing = plants(RESORT, createRandom(1));

    it('lets no crown of a tree grow through its roofs', () => {
        const roofs = mallRoofs().map(points);
        const reach = { round: 0.6, conifer: 0.3, palm: 0.04, shrub: 0 } as const;
        const grown = growing.filter(
            ({ kind, x, z, size }) =>
                kind !== 'shrub' &&
                roofs.some(
                    (roof) => contains(roof, x, z) || edgeDistance(roof, x, z) < reach[kind] * size,
                ),
        );
        expect(grown).toEqual([]);
    });

    it('has every tree that was placed by hand, even where only some plants are drawn', () => {
        const drawn = growing.slice(0, Math.floor(growing.length * 0.7));
        const among = (list: typeof growing) =>
            MALL_TREES.filter(([x, z]) =>
                list.some((plant) => Math.hypot(plant.x - x, plant.z - z) < 0.01),
            );
        expect(MALL_TREES.filter((tree) => !among(growing).includes(tree))).toEqual([]);
        expect(among(drawn).length).toBeGreaterThan(MALL_TREES.length * 0.6);
    });
});
