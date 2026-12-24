import { describe, expect, it } from 'vitest';

import type { ResortMap } from '../page/map/types';
import { buildingMesh } from '../page/scene/building-mesh';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const withBuildings = (buildings: ResortMap['buildings']): ResortMap => ({
    ...RESORT,
    buildings,
    rocks: [],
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

    it('builds the same park twice', () => {
        const [a, b] = [1, 1].map((seed) => buildingMesh(RESORT, createRandom(seed)));
        expect(a?.positions).toEqual(b?.positions);
    });
});
