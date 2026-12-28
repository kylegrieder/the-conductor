import { Color, Group, type Object3D } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { instanced } from './instances';
import { landFootprints } from './land-footprints';
import { bayPairs, BAY } from './lot-bays';
import { litMaterial, type Uniforms } from './materials';
import { contains, extent, points, ringArea, segments } from './outline';
import { parkedShape, roofBays, type Parked } from './parking-structures';
import { createRandom, pick } from './random';
import { LANE } from './streets';
import { nearSegment, surroundingTrees, type SurroundingTree } from './surrounding-spots';

const PAINT = [
    '#ecece8',
    '#c4c7ca',
    '#8d9196',
    '#3a3d42',
    '#26282b',
    '#8c1f1c',
    '#2d4d78',
] as const;
const LEVEL = 0.03;
const HALF = { wide: 0.1, long: 0.22 } as const;
const CLEAR = { road: 0.55, path: 0.4, tree: 0.3 } as const;

type Spot = Pick<SurroundingTree, 'x' | 'z'>;
type Box = ReturnType<typeof extent>;
const meets = (a: Box, b: Box, gap: number): boolean =>
    a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;

const shapeOf = (outline: Flat) => {
    const corners = points(outline);
    return { corners, around: extent(corners) };
};

// All that the map has on top of its lots, measured once for every one of them.
function obstacles(map: ResortMap) {
    const { surroundings, streets, buildings, green } = map;
    const covers = [
        ...landFootprints(map),
        ...[...buildings, ...surroundings.buildings].map(({ outline }) => outline),
        ...surroundings.plazas,
        ...map.plazas,
        ...surroundings.pools,
        ...[...surroundings.green, ...green].map(({ outline }) => outline),
    ].map(shapeOf);
    const lines = [
        ...[...surroundings.roads, surroundings.tramway].map((line) => [line, CLEAR.road] as const),
        ...[...surroundings.paths, ...map.paths].map((line) => [line, CLEAR.path] as const),
        ...streets.map(({ line, lanes }) => [line, (lanes * LANE) / 2 + CLEAR.path] as const),
    ].flatMap(([line, reach]) =>
        segments(line).map((segment) => ({ segment, around: extent(segment), reach })),
    );
    const lots = [...map.parking, ...surroundings.parking].map((outline) => ({
        outline,
        ...shapeOf(outline),
        size: ringArea(points(outline)),
    }));
    return { covers, lines, lots };
}

// Whether a car can stand at a place in one lot, clear of all that lies on top of it.
function clearIn(
    { covers: solids, lines: ways, lots }: ReturnType<typeof obstacles>,
    trees: readonly Spot[],
    lot: Flat,
) {
    const box = extent(points(lot));
    const size = ringArea(points(lot));
    // A smaller lot inside this one has its own rows.
    const inner = lots.filter((other) => other.outline !== lot && other.size < size);
    const covers = [...solids, ...inner].filter(({ around }) => meets(around, box, 0));
    const lines = ways.filter(({ around, reach }) => meets(around, box, reach));
    const near = trees.filter(({ x, z }) => meets({ x0: x, x1: x, z0: z, z1: z }, box, CLEAR.tree));
    // One row at a time, because most of what is in a lot is nowhere near any one row.
    return (z: number) => {
        const row = { x0: box.x0, x1: box.x1, z0: z - HALF.long, z1: z + HALF.long };
        const [over, beside, trunks] = [
            covers.filter(({ around }) => meets(around, row, 0)),
            lines.filter(({ around, reach }) => meets(around, row, reach)),
            near.filter((tree) => Math.abs(tree.z - z) < CLEAR.tree),
        ];
        return (x: number): boolean => {
            const [west, east] = [x - HALF.wide, x + HALF.wide];
            const isCovered = ({ corners, around }: (typeof covers)[number]) =>
                around.x0 < east &&
                around.x1 > west &&
                (contains(corners, x, z) ||
                    [west, east].some(
                        (side) =>
                            contains(corners, side, row.z0) || contains(corners, side, row.z1),
                    ));
            return !(
                over.some(isCovered) ||
                trunks.some((tree) => Math.hypot(tree.x - x, tree.z - z) < CLEAR.tree) ||
                beside.some(
                    ({ segment, around, reach }) =>
                        around.x0 - reach < x &&
                        around.x1 + reach > x &&
                        nearSegment(segment, x, z, reach),
                )
            );
        };
    };
}

export function lotBays(
    map: ResortMap,
    planted: readonly SurroundingTree[] = surroundingTrees(map),
): readonly Parked[] {
    const known = obstacles(map);
    const trees: Spot[] = [
        ...planted,
        ...points([...map.trees, ...map.surveyedTrees]).map(({ x, y: z }) => ({ x, z })),
    ];
    return [...map.parking, ...map.surroundings.parking].flatMap((lot) => {
        const clearAlong = clearIn(known, trees, lot);
        const rows = new Map<number, (x: number) => boolean>();
        return bayPairs(lot).flatMap(([left, top]) =>
            [0, 1].flatMap((side): Parked[] => {
                const [x, z] = [left + BAY.wide / 2, top + BAY.long * (side + 0.5)];
                const isClear = rows.get(z) ?? clearAlong(z);
                rows.set(z, isClear);
                return isClear(x) ? [{ at: [x, LEVEL, z], turn: side ? Math.PI : 0 }] : [];
            }),
        );
    });
}

export interface ParkedCars {
    readonly object: Object3D;
    // How much of every lot and structure is taken, from 0 to 1.
    setShare(share: number): void;
}

export function createParkedCars(map: ResortMap, uniforms: Uniforms): ParkedCars {
    const random = createRandom(53);
    const material = litMaterial(uniforms, { surface: 'car', vertexColors: true });
    // One mesh for each side of the resort, so that the side out of view is not drawn.
    const bays = [...roofBays(), ...lotBays(map)];
    const meshes = [true, false].map((west) => {
        const cars = bays
            .filter(({ at: [x] }) => x < -40 === west)
            .map((bay) => ({ ...bay, order: random(), colour: new Color(pick(random, PAINT)) }))
            // Shuffled, so any number taken from the front is spread over every lot.
            .toSorted((a, b) => a.order - b.order)
            .map(({ at, turn, colour }) => ({ at, turn, colour, size: [1, 1, 1] as const }));
        const mesh = instanced(parkedShape(), material, cars);
        mesh.castShadow = false;
        mesh.computeBoundingSphere();
        mesh.frustumCulled = true;
        return { mesh, most: cars.length };
    });
    return {
        object: new Group().add(...meshes.map(({ mesh }) => mesh)),
        setShare(share) {
            for (const { mesh, most } of meshes) mesh.count = Math.round(most * share);
        },
    };
}
