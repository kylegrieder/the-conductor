import { Box3, Mesh, Ray, Scene, Triangle, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createFantasyland } from '../page/1955/fantasyland';
import { createFrontierland } from '../page/1955/frontierland';
import { createOldMainStreet } from '../page/1955/main-street';
import type { OldPark } from '../page/1955/old-park';
import { createOutside } from '../page/1955/outside';
import { createRailroad } from '../page/1955/railroad';
import { createSigns, type Signs } from '../page/1955/signs';
import { createTomorrowland } from '../page/1955/tomorrowland';
import packed from '../page/map/1955.json';
import { unpackMap } from '../page/map/packed-map';
import { createUniforms } from '../page/scene/materials';

const shares = (count: number) => Array.from({ length: count }, (_, i) => (i + 0.5) / count);
const [ACROSS, DOWN] = [shares(13), shares(5)];
// A passer-by stands further off than this, and a train at its platform is no fault of the sign.
const CLEAR = 0.25;

function hangAll() {
    const park = unpackMap<OldPark>(packed);
    const uniforms = createUniforms();
    const sheet = createSigns();
    const words: string[] = [];
    const signs: Signs = {
        ...sheet,
        group(...at) {
            const hang = sheet.group(...at);
            return (text, ...rest) => {
                words.push(text);
                hang(text, ...rest);
            };
        },
    };
    const scene = new Scene().add(
        createOldMainStreet(uniforms, signs).object,
        createRailroad(park, uniforms, signs).object,
        createFantasyland(park, uniforms, signs).object,
        createTomorrowland(park, uniforms, signs).object,
        createFrontierland(park, uniforms, signs),
        createOutside(park, uniforms, signs).object,
    );
    scene.updateMatrixWorld();
    return { words, scene, corners: sheet.shape().getAttribute('position') };
}

function trianglesOf(scene: Scene): readonly Triangle[] {
    const found: Triangle[] = [];
    scene.traverse((each) => {
        if (!(each instanceof Mesh)) return;
        const position = each.geometry.getAttribute('position');
        const index = each.geometry.getIndex();
        const corner = (i: number) =>
            new Vector3()
                .fromBufferAttribute(position, index ? index.getX(i) : i)
                .applyMatrix4(each.matrixWorld);
        for (let i = 0; i + 2 < (index?.count ?? position.count); i += 3)
            found.push(new Triangle(corner(i), corner(i + 1), corner(i + 2)));
    });
    return found;
}

describe('the signs of 1955', () => {
    it('have nothing standing in front of their lettering', () => {
        const { words, scene, corners } = hangAll();
        expect(corners.count).toBe(words.length * 4);
        const triangles = trianglesOf(scene);
        const ray = new Ray();
        const [hit, bounds] = [new Vector3(), new Box3()];
        const hidden = words.flatMap((text, i) => {
            const [topLeft, topRight, low, end] = [0, 1, 2, 3].map((corner) =>
                new Vector3().fromBufferAttribute(corners, i * 4 + corner),
            );
            if (!topLeft || !topRight || !low || !end) return [text];
            const box = new Box3().setFromPoints([topLeft, topRight, low, end]);
            box.expandByScalar(CLEAR);
            const near = triangles.filter(({ a, b, c }) =>
                bounds.setFromPoints([a, b, c]).intersectsBox(box),
            );
            const [right, down] = [topRight.clone().sub(topLeft), low.clone().sub(topLeft)];
            ray.direction.crossVectors(down, right).normalize();
            const blocked = ACROSS.flatMap((x) =>
                DOWN.filter((y) => {
                    ray.origin.copy(topLeft).addScaledVector(right, x).addScaledVector(down, y);
                    ray.origin.addScaledVector(ray.direction, 0.0005);
                    return near.some(
                        ({ a, b, c }) =>
                            ray.intersectTriangle(a, b, c, false, hit) &&
                            hit.distanceTo(ray.origin) < CLEAR,
                    );
                }),
            );
            return blocked.length > ACROSS.length * DOWN.length * 0.08
                ? [`${text}: ${blocked.length}`]
                : [];
        });
        expect(hidden).toEqual([]);
    });
});
