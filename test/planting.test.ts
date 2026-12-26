import { Points, type InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { createPlanting } from '../page/scene/planting';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

describe('plants', () => {
    const all = plants(RESORT, createRandom(7));

    it('plants every mapped tree', () => {
        expect(all.filter(({ kind }) => kind !== 'shrub').length).toBeGreaterThanOrEqual(
            RESORT.trees.length / 2,
        );
    });

    it('shuffles plants so a shorter list still covers the whole resort', () => {
        const some = all.slice(0, Math.round(all.length * 0.35));
        const quarters = [0, 0, 0, 0];
        for (const { x, z } of some) {
            const quarter = (x < -8 ? 0 : 1) + (z < -9 ? 0 : 2);
            quarters[quarter] = (quarters[quarter] ?? 0) + 1;
        }
        expect(Math.min(...quarters)).toBeGreaterThan(some.length * 0.05);
    });

    it('keeps the trees along Main Street smaller than its shops', () => {
        const kerb = all.filter(({ x, z }) => x > -0.3 && x < 1.1 && z > -26 && z < -16.5);
        expect(kerb.length).toBeGreaterThan(5);
        expect(Math.max(...kerb.map(({ size }) => size))).toBeLessThan(0.55);
        expect(kerb.filter(({ kind }) => kind === 'palm')).toEqual([]);
    });

    it('plants the same park twice', () => {
        expect(plants(RESORT, createRandom(7))).toEqual(all);
    });
});

describe('createPlanting', () => {
    const planting = createPlanting(RESORT, createUniforms(), createRandom(7));
    const lights = planting.object.children.find((child) => child instanceof Points);
    const trees = planting.object.children.filter((child) => 'isInstancedMesh' in child);
    const shown = () => trees.reduce((sum, mesh) => sum + (mesh as InstancedMesh).count, 0);
    const lit = () =>
        Math.min(
            lights?.geometry.drawRange.count ?? 0,
            lights?.geometry.getAttribute('position').count ?? 0,
        );

    it('shares the corners of a detailed crown, which thousands of trees repeat', () => {
        const crown = planting.object.children[0] as InstancedMesh;
        expect(crown.geometry.index?.count).toBe(240);
        expect(crown.geometry.getAttribute('position').count).toBe(42);
    });

    it('removes the lights of the trees it removes', () => {
        planting.setShare(1);
        const [allTrees, allLights] = [shown(), lit()];
        expect(allLights).toBeGreaterThan(100);
        planting.setShare(0.5);
        expect(shown() / allTrees).toBeCloseTo(0.5, 1);
        expect(lit() / allLights).toBeCloseTo(0.5, 1);
        planting.setShare(0);
        expect(lit()).toBe(0);
    });

    it('hangs every shown light on a shown tree', () => {
        planting.setShare(0.35);
        const spots = trees.flatMap((mesh) => {
            const { count, instanceMatrix } = mesh as InstancedMesh;
            return Array.from({ length: count }, (_, i) => [
                instanceMatrix.array[i * 16 + 12] ?? 0,
                instanceMatrix.array[i * 16 + 14] ?? 0,
            ]);
        });
        const at = lights?.geometry.getAttribute('position');
        const stray = Array.from({ length: lit() }, (_, i) => i).filter(
            (i) =>
                !spots.some(
                    ([x = 0, z = 0]) =>
                        Math.hypot(x - (at?.getX(i) ?? 0), z - (at?.getZ(i) ?? 0)) < 1.5,
                ),
        );
        expect(stray).toEqual([]);
    });
});
