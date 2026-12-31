import { Color, Group, type Object3D } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { instanced } from './instances';
import { landFootprints } from './land-footprints';
import { bayRows } from './lot-bays';
import { litMaterial, type Uniforms } from './materials';
import { contains, extent, points, ringArea, segments } from './outline';
import { parkedShape, roofBays, type Parked } from './parking-structures';
import { createRandom, pick } from './random';
import { LANE } from './streets';
import { hotelGarageBays } from './disneyland-hotel';
import { placeGarageBays } from './pixar-place-hotel';
import { nearSegment, surroundingTrees, type SurroundingTree } from './surrounding-spots';

const PAINT = [
    '#ecece8',
    '#e6e7e6',
    '#dfe1e2',
    '#d3d6d8',
    '#b4b8bb',
    '#787d82',
    '#4a4e53',
    '#c4c7ca',
    '#a3a8ad',
    '#8d9196',
    '#5b6066',
    '#3a3d42',
    '#303338',
    '#26282b',
    '#1f2124',
    '#6d2a28',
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

interface Beside extends Omit<ReturnType<typeof obstacles>, 'lots'> {
    readonly trees: readonly Spot[];
}

const within = ({ covers, lines, trees }: Beside, box: Box): Beside => ({
    covers: covers.filter(({ around }) => meets(around, box, 0)),
    lines: lines.filter(({ around, reach }) => meets(around, box, reach)),
    trees: trees.filter(({ x, z }) => meets({ x0: x, x1: x, z0: z, z1: z }, box, CLEAR.tree)),
});

const holds = ({ x0, x1, z0, z1 }: Box, x: number, z: number, reach = 0): boolean =>
    x > x0 - reach && x < x1 + reach && z > z0 - reach && z < z1 + reach;

// Whether a car can stand at a place, clear of all that lies there.
function isClear({ covers, lines, trees }: Beside, { at: [x, , z], turn }: Parked): boolean {
    const [ahead, across] = [Math.sin(turn), Math.cos(turn)];
    const corners = [-1, 1].flatMap((side) =>
        [-1, 1].map((end) => [
            x + across * HALF.wide * side + ahead * HALF.long * end,
            z - ahead * HALF.wide * side + across * HALF.long * end,
        ]),
    );
    const isCovered = (cover: (typeof covers)[number]) =>
        [[x, z], ...corners].some(
            ([a = 0, b = 0]) => holds(cover.around, a, b) && contains(cover.corners, a, b),
        );
    return !(
        trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < CLEAR.tree) ||
        lines.some(
            ({ segment, around, reach }) =>
                holds(around, x, z, reach) && nearSegment(segment, x, z, reach),
        ) ||
        covers.some(isCovered)
    );
}

export function lotBays(
    map: ResortMap,
    planted: readonly SurroundingTree[] = surroundingTrees(map),
): readonly Parked[] {
    const { covers, lines, lots } = obstacles(map);
    const trees: Spot[] = [
        ...planted,
        ...points([...map.trees, ...map.surveyedTrees]).map(({ x, y: z }) => ({ x, z })),
    ];
    return [...map.parking, ...map.surroundings.parking].flatMap((lot) => {
        const corners = points(lot);
        const size = ringArea(corners);
        // A smaller lot inside this one has its own rows.
        const inner = lots.filter((other) => other.outline !== lot && other.size < size);
        const beside = within({ covers: [...covers, ...inner], lines, trees }, extent(corners));
        return bayRows(lot).flatMap((bays) => {
            const row = bays.map(({ x, z, long: [dx, dz] }): Parked => ({
                at: [x, LEVEL, z],
                turn: Math.atan2(dx, dz),
            }));
            const { x0, x1, z0, z1 } = extent(points(row.flatMap(({ at: [x, , z] }) => [x, z])));
            const { long } = HALF;
            // One row at a time, because most of what is in a lot is nowhere near any one row
            const strip = { x0: x0 - long, x1: x1 + long, z0: z0 - long, z1: z1 + long };
            const near = within(beside, strip);
            return row.filter((car) => isClear(near, car));
        });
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
    const bays = [...roofBays(map), ...hotelGarageBays(), ...placeGarageBays(), ...lotBays(map)];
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
