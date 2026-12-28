import { Color, DirectionalLight, PerspectiveCamera, Scene, ShaderMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createLighting } from '../page/scene/lighting';
import { createUniforms } from '../page/scene/materials';
import { createRain } from '../page/scene/rain';

const NOON = Date.parse('2026-12-29T20:00:00Z');

describe('the rain', () => {
    const camera = new PerspectiveCamera();
    camera.position.set(0, 20, 0);
    camera.lookAt(0, 0, -20);
    camera.updateMatrixWorld();
    const orbit = () => ({ x: 0, y: 0, z: 0, distance: 30, turn: 0, tilt: 0.5 });

    it('is not drawn at all while it is dry', () => {
        const { object, move } = createRain(createUniforms());
        move(0.1, { camera, orbit }, 0.5);
        expect(object.visible).toBe(true);
        move(0.1, { camera, orbit }, 0);
        expect(object.visible).toBe(false);
    });

    it('falls in front of the camera, however far away that is', () => {
        const { object, move } = createRain(createUniforms());
        move(0.1, { camera, orbit }, 1);
        const { material } = object;
        if (!(material instanceof ShaderMaterial)) throw new Error('No rain');
        const { middle, reach } = material.uniforms;
        const towards = new Vector3().subVectors(middle?.value, camera.position);
        expect(towards.dot(camera.getWorldDirection(new Vector3()))).toBeCloseTo(13.5);
        expect(reach?.value).toBe(30);
    });
});

describe('a grey day', () => {
    const lit = (cloud: number, rain: number) => {
        const [scene, uniforms] = [new Scene(), createUniforms()];
        createLighting(scene, uniforms).update(NOON, { cloud, rain }, 1, false);
        const sun = scene.children.find((child) => child instanceof DirectionalLight);
        const { r, b } = uniforms.zenith.value as Color;
        return {
            sun: sun?.intensity ?? 0,
            blue: b - r,
            near: (scene.fog as { near: number }).near,
        };
    };

    it('takes the blue from the sky and the strength from the sun', () => {
        const [clear, cloudy, wet] = [lit(0, 0), lit(1, 0), lit(1, 1)];
        expect(cloudy.blue).toBeLessThan(clear.blue / 2);
        expect(cloudy.sun).toBeLessThan(clear.sun / 2);
        expect(wet.sun).toBeLessThan(cloudy.sun);
        expect(wet.near).toBeLessThan(cloudy.near);
    });
});
