import { DirectionalLight, Scene, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { createLighting } from '../page/scene/lighting';
import { createUniforms } from '../page/scene/materials';

it('covers the whole resort with shadows, though Three.js does not make their map', () => {
    const scene = new Scene();
    createLighting(scene, createUniforms()).setShadowSize(2048);
    const sun = scene.children.find((child) => child instanceof DirectionalLight);
    expect(sun?.shadow.map?.width).toBe(2048);
    const edge = new Vector3(72, 84, -1).applyMatrix4(
        sun?.shadow.camera.projectionMatrix ?? scene.matrix,
    );
    expect(edge.x).toBeCloseTo(1);
    expect(edge.y).toBeCloseTo(1);
});
