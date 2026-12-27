import {
    BackSide,
    ConeGeometry,
    DoubleSide,
    FrontSide,
    Group,
    Mesh,
    MeshBasicMaterial,
    Raycaster,
    Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';

import { createBuildings } from '../page/scene/buildings';
import { footings } from '../page/scene/footings';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';

describe('footings', () => {
    const uniforms = createUniforms();
    const heights = footings(RESORT, [
        createBuildings(RESORT, uniforms, createRandom(7)),
        createLandmarks(RESORT, uniforms).solid,
    ]);
    const under = (name: string) => heights.get(RIDES.find((r) => r.name === name)?.id ?? '');

    it('stands a column on top of the mountain or tower it would be hidden in', () => {
        expect(under('Matterhorn Bobsleds')).toBeGreaterThan(4);
        expect(under('Guardians of the Galaxy')).toBeGreaterThan(5);
    });

    it('stands the treehouse column on top of its tree', () => {
        expect(under('Adventureland Treehouse')).toBeGreaterThan(1.5);
    });

    it('stands a column on the ground in the open air', () => {
        expect(under('Casey Jr. Circus Train')).toBe(0);
    });

    it('stands Dumbo’s column on top of the ride’s balloon', () => {
        expect(under('Dumbo the Flying Elephant')).toBeGreaterThan(1);
    });

    it('knows the footing of every ride', () => {
        expect(heights.size).toBe(RESORT.rides.length);
    });
});

describe('a footing', () => {
    it('is where a ray from above would land, whichever way a shape faces or is mirrored', () => {
        const random = createRandom(5);
        const between = (low: number, high: number) => low + random() * (high - low);
        for (const side of [FrontSide, BackSide, DoubleSide]) {
            const shapes = Array.from({ length: 80 }, () => {
                const cone = new Mesh(
                    new ConeGeometry(between(1, 4), between(1, 5), 7, 1, random() < 0.5),
                    new MeshBasicMaterial({ side }),
                );
                cone.position.set(between(-20, 20), between(2, 6), between(-20, 20));
                cone.rotation.set(between(0, 6), between(0, 6), between(0, 6));
                cone.scale.x = random() < 0.5 ? -1 : 1.5;
                return cone;
            });
            const solids = new Group().add(...shapes);
            const rides = Array.from({ length: 60 }, (_, i) => ({
                id: String(i),
                x: between(-20, 20),
                z: between(-20, 20),
            }));
            const heights = footings({ ...RESORT, rides }, [solids]);
            rides.forEach(({ id, x, z }) => {
                const ray = new Raycaster(new Vector3(x, 50, z), new Vector3(0, -1, 0));
                const top = Math.max(ray.intersectObject(solids)[0]?.point.y ?? 0, 0);
                expect(heights.get(id)).toBeCloseTo(top, 4);
            });
        }
    });
});
