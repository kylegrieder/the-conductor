import { Mesh, MeshBasicMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import { buildingMesh } from '../page/scene/building-mesh';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';
import { toGeometry } from '../page/scene/triangle-list';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { coplanar } from './coplanar';
import { RESORT } from './map-fixture';

const blocks = new Mesh(
    toGeometry(buildingMesh({ ...RESORT, rocks: [], mesas: [] }, createRandom(3))),
    new MeshBasicMaterial(),
);

describe('walls that share a plane', () => {
    it("are found nowhere round Goofy's Sky School", () => {
        const land = createWaterfront(RESORT, createUniforms());
        expect(coplanar([blocks, land], [-43, -31, 26, 36])).toEqual([]);
    });

    it('are drawn once by the buildings of the map, even where one lies inside another', () => {
        expect(coplanar([blocks], [-60, 40, -85, 65])).toEqual([]);
    });
});
