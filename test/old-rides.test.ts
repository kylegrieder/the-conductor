import { InstancedMesh, Matrix4, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { createFantasyland } from '../page/1955/fantasyland';
import { createOldMainStreet } from '../page/1955/main-street';
import type { OldPark } from '../page/1955/old-park';
import { createSigns } from '../page/1955/signs';
import packed from '../page/map/1955.json';
import { unpackMap } from '../page/map/packed-map';
import { createUniforms } from '../page/scene/materials';

const park = unpackMap<OldPark>(packed);

const named = (object: Object3D, name: string) => object.getObjectByName(name);

describe('Dumbo in 1955', () => {
    const { whirls } = createFantasyland(park, createUniforms(), createSigns());

    it('has ten elephants, evenly spaced round the hub', () => {
        const elephants = named(whirls.object, 'elephants');
        if (!(elephants instanceof InstancedMesh)) throw new Error('There are no elephants');
        expect(elephants.count).toBe(10);
        const angles = Array.from({ length: 10 }, (_, i) => {
            const pose = new Matrix4();
            elephants.getMatrixAt(i, pose);
            return Math.atan2(pose.elements[12], pose.elements[14]);
        }).toSorted((a, b) => a - b);
        for (const [i, angle] of angles.entries())
            if (i) expect(angle - (angles[i - 1] ?? 0)).toBeCloseTo((Math.PI * 2) / 10, 5);
    });

    it('has an arm and a rug for each of them', () => {
        for (const name of ['Dumbo’s arms', 'elephants’ hats and rugs'])
            expect(named(whirls.object, name)).toHaveProperty('count', 10);
    });
});

describe('Main Street in 1955', () => {
    it('has a fire wagon that horses pull along the road', () => {
        const street = createOldMainStreet(createUniforms(), createSigns());
        const wagon = named(street.object, 'fire wagon');
        const before = wagon?.position.clone();
        street.move(60);
        expect(before && wagon?.position.distanceTo(before)).toBeGreaterThan(0.5);
    });
});
