import {
    BufferAttribute,
    BufferGeometry,
    DoubleSide,
    Mesh,
    MeshBasicMaterial,
    Raycaster,
    Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';

import type { ResortMap } from '../page/map/types';
import { buildingMesh, roofUnits } from '../page/scene/building-mesh';
import { contains, ring } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const withBuildings = (buildings: ResortMap['buildings']): ResortMap => ({
    ...RESORT,
    buildings,
    rocks: [],
    mesas: [],
});
const heights = (positions: Float32Array) => positions.filter((_, i) => i % 3 === 1);
const highest = (positions: Float32Array) => heights(positions).reduce((a, b) => Math.max(a, b), 0);

describe('buildingMesh', () => {
    it('gives every building walls and a roof', () => {
        for (const outline of [
            [-20, 0, -19, 0, -19, 1, -20, 1],
            [-20, 0, -12, 0, -12, 8, -20, 8],
        ]) {
            const { positions } = buildingMesh(
                withBuildings([{ height: 1, outline }]),
                createRandom(1),
            );
            expect(highest(positions)).toBeGreaterThanOrEqual(1.25);
            expect(Math.min(...heights(positions))).toBe(0);
        }
    });

    it('leaves a courtyard open to the sky, with walls around it', () => {
        const outline = [-20, 0, -10, 0, -10, 10, -20, 10];
        const holes = [[-17, 3, -13, 3, -13, 7, -17, 7]];
        const { positions } = buildingMesh(
            withBuildings([{ height: 1, outline, holes }]),
            createRandom(1),
        );
        const mesh = new Mesh(
            new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3)),
            new MeshBasicMaterial({ side: DoubleSide }),
        );
        const hits = (x: number, y: number, z: number, direction: Vector3) =>
            new Raycaster(new Vector3(x, y, z), direction).intersectObject(mesh).length;
        const down = new Vector3(0, -1, 0);
        expect(hits(-15.1, 9, 5.2, down)).toBe(0);
        expect(hits(-19.1, 9, 5.2, down)).toBeGreaterThan(0);
        expect(hits(-15.1, 0.5, 5.2, new Vector3(1, 0, 0))).toBeGreaterThan(1);
    });

    it('gives the timber hotel brown walls and rows of windows', () => {
        const outline = [-30, 5, -20, 5, -20, 15, -30, 15];
        const build = (style?: 'timber') => {
            const map = withBuildings([{ height: 1.7, outline, ...(style && { style }) }]);
            return buildingMesh(map, createRandom(1));
        };
        const [timber, plain] = [build('timber'), build()];
        const [red = 0, , blue = 0] = timber.colours;
        expect(red).toBeGreaterThan(blue * 1.5);
        expect(timber.walls.some((value, i) => i % 3 === 1 && value === 1)).toBe(true);
        expect(plain.walls.some((value, i) => i % 3 === 1 && value === 1)).toBe(false);
    });

    it('leaves out buildings replaced by a landmark', () => {
        const [x, z] = RESORT.landmarks.matterhorn;
        const outline = [x, z, x + 0.5, z, x + 0.5, z + 0.5, x, z + 0.5];
        const map = withBuildings([{ height: 1, outline }]);
        expect(buildingMesh(map, createRandom(1)).positions).toHaveLength(0);
    });

    it('contains no broken numbers', () => {
        const { positions, colours, walls } = buildingMesh(RESORT, createRandom(1));
        expect(positions.length).toBeGreaterThan(50_000);
        expect([positions, colours, walls].every((list) => list.every(Number.isFinite))).toBe(true);
    });

    it('seeds window lights with whole numbers, which stay steady across a wall', () => {
        const { walls } = buildingMesh(RESORT, createRandom(1));
        expect(walls.filter((_, i) => i % 3 === 2).every(Number.isInteger)).toBe(true);
    });

    it('builds the same park twice', () => {
        const [a, b] = [1, 1].map((seed) => buildingMesh(RESORT, createRandom(seed)));
        expect(a?.positions).toEqual(b?.positions);
    });
});

describe('an open canopy', () => {
    const outline = [-20, 0, -8, 0, -8, 2, -18, 2, -18, 12, -20, 12];
    const map = withBuildings([{ height: 1, outline, style: 'canopy' }]);

    it('stands only on posts, all of them under its roof', () => {
        const { positions } = buildingMesh(map, createRandom(1));
        const feet = Array.from({ length: positions.length / 3 }, (_, i) =>
            positions.slice(i * 3, i * 3 + 3),
        ).filter(([, y]) => y === 0);
        expect(feet.length).toBeGreaterThan(0);
        const outside = feet.filter(([x = 0, , z = 0]) => !contains(ring(outline), x, z));
        expect(outside).toEqual([]);
        const corners = feet.filter(([x = 0, , z = 0]) => x === -20 && z === 0);
        expect(corners).toEqual([]);
    });

    it('carries no air conditioners', () => {
        expect(roofUnits(map, createRandom(1))).toEqual([]);
    });
});
