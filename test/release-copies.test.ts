import {
    BoxGeometry,
    BufferAttribute,
    Group,
    InstancedMesh,
    InterleavedBufferAttribute,
    Mesh,
} from 'three';
import { describe, expect, it } from 'vitest';

import { releaseCopies } from '../page/scene/release-copies';
import { slimGeometry } from '../page/scene/slim-geometry';

const painted = () => {
    const geometry = new BoxGeometry();
    const { count } = geometry.getAttribute('position');
    geometry.setAttribute('color', new BufferAttribute(new Uint8Array(count * 4), 4));
    return geometry;
};
const upload = (mesh: Mesh) =>
    Object.values(mesh.geometry.attributes).forEach((attribute) => {
        if (attribute instanceof BufferAttribute) attribute.onUploadCallback();
    });

describe('letting go of copies', () => {
    it('drops only the colours, and only once the graphics card has them', () => {
        const wall = new Mesh(painted());
        const colour = wall.geometry.getAttribute('color');
        releaseCopies(new Group().add(wall));
        expect(colour.array).toHaveLength(96);
        upload(wall);
        expect(colour.array).toHaveLength(0);
        expect(colour.count).toBe(24);
        // The decorations and the drawing in lines still look at these.
        expect(wall.geometry.getAttribute('position').array).toHaveLength(72);
        expect(wall.geometry.index?.array).toHaveLength(36);
    });

    it('drops the padded colours that the buildings have', () => {
        const wall = new Mesh(slimGeometry(painted()));
        const colour = wall.geometry.getAttribute('color');
        if (!(colour instanceof InterleavedBufferAttribute)) throw new Error('No longer padded');
        releaseCopies(new Group().add(wall));
        expect(colour.data.array).toHaveLength(96);
        colour.data.onUploadCallback();
        expect(colour.data.array).toHaveLength(0);
        expect(colour.count).toBe(24);
    });

    it('leaves alone what is drawn many times over', () => {
        const cars = new InstancedMesh(painted(), undefined, 2);
        releaseCopies(new Group().add(cars));
        upload(cars);
        expect(cars.geometry.getAttribute('color').array).toHaveLength(96);
    });
});
