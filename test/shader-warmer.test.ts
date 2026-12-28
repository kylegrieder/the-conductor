import {
    BoxGeometry,
    Color,
    DoubleSide,
    Group,
    InstancedMesh,
    Mesh,
    MeshLambertMaterial,
} from 'three';
import { describe, expect, it } from 'vitest';

import { createShadowStandIns } from '../page/scene/shader-warmer';

const box = new BoxGeometry();
const casting = <T extends Mesh>(mesh: T): T => Object.assign(mesh, { castShadow: true });

describe('readying the shadows', () => {
    it('makes one stand-in for each kind of shadow, and none twice', () => {
        const wall = new MeshLambertMaterial();
        const coloured = casting(new InstancedMesh(box, wall, 1));
        coloured.setColorAt(0, new Color('red'));
        const park = new Group().add(
            casting(new Mesh(box, wall)),
            casting(new Mesh(box, new MeshLambertMaterial())),
            casting(new Mesh(box, new MeshLambertMaterial({ side: DoubleSide }))),
            casting(new InstancedMesh(box, wall, 1)),
            coloured,
            new Mesh(box, wall),
        );
        const standIns = createShadowStandIns();
        expect(standIns(park).children).toHaveLength(4);
        expect(standIns(park).children).toHaveLength(0);
    });
});
