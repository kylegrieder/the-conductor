import { Color, DirectionalLight, Object3D, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createLighting } from '../page/scene/lighting';
import type { Uniforms } from '../page/scene/materials';

const uniforms = {
    night: { value: 0 },
    zenith: { value: new Color() },
    horizon: { value: new Color() },
    ambient: { value: new Color() },
    sunColour: { value: new Color() },
    sunDirection: { value: new Vector3() },
} as unknown as Uniforms;

describe('the shadows of the park', () => {
    it('are cast by everything outside, even if they are redrawn while a guest is in a room', () => {
        const scene = new Scene();
        createLighting(scene, uniforms);
        const sun = scene.children.find((child) => child instanceof DirectionalLight);
        const { mask } = sun?.shadow.camera.layers ?? { mask: 0 };
        // Three.js goes by the viewing camera instead unless there is a layer here besides the first.
        expect(mask & ~1).not.toBe(0);
        expect(new Object3D().layers.mask & mask).not.toBe(0);
    });
});
