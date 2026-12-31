import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createRandom } from '../page/scene/random';
import { buildingMesh } from '../page/scene/building-mesh';
import { createUniforms } from '../page/scene/materials';
import { plants } from '../page/scene/plants';
import { createTomorrowland } from '../page/scene/tomorrowland';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';

const land = createTomorrowland(RESORT, createUniforms());
const blocks = new Mesh(toGeometry(buildingMesh(RESORT, createRandom(1))), new MeshBasicMaterial());

type Spot = readonly [x: number, z: number];

const topOf = (model: Mesh, x: number, z: number) =>
    new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0)).intersectObject(model)[0]?.point.y ??
    0;

describe('the roofs round Space Mountain’s courtyard', () => {
    it.each<readonly [string, Spot, Spot, Spot]>([
        ['eastern', [17.8, -25], [18.4, -25], [18.65, -25]],
        ['western', [14.1, -27], [13.65, -27], [13, -27.2]],
    ])('step down to a trough on the %s wing', (_, ledge, trough, roof) => {
        const low = topOf(land, ...trough);
        expect(topOf(land, ...ledge)).toBeGreaterThan(low + 0.03);
        expect(topOf(land, ...roof)).toBeGreaterThan(low + 0.1);
    });

    it('have a long skylight on both wings', () => {
        for (const [x, z] of [
            [19.05, -24.5],
            [12.5, -26.9],
        ] as const) {
            expect(topOf(land, x, z)).toBeGreaterThan(1.2);
        }
    });
});

describe('the old PeopleMover track in front of Alien Pizza Planet', () => {
    it('curves past the restaurant under the open sky', () => {
        for (const share of [0.3, 0.5, 0.7]) {
            const [x, z] = [18.5 + 1.7 * share, -27.2 - 2.2 * share];
            expect(topOf(land, x, z)).toBeGreaterThan(0.65);
            expect(topOf(land, x, z)).toBeLessThan(0.85);
            expect(topOf(blocks, x, z)).toBe(0);
        }
    });
});

describe('the round planter in the middle of Tomorrowland', () => {
    it('has a few small trees, not a wood', () => {
        const trees = plants(RESORT, createRandom(1)).filter(
            ({ kind, x, z }) => kind !== 'shrub' && Math.hypot(x - 17.85, z + 30.25) < 1.1,
        );
        expect(trees.length).toBeGreaterThan(2);
        expect(trees.length).toBeLessThan(6);
        expect(Math.max(...trees.map(({ size }) => size))).toBeLessThan(0.5);
    });
});
