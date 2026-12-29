import { Color, DirectionalLight, PerspectiveCamera, Scene, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { createLighting } from '../page/scene/lighting';
import { createUniforms } from '../page/scene/materials';
import { createRain } from '../page/scene/rain';
import { createRainfall } from '../page/scene/rainfall';
import { createSkyChange } from '../page/scene/sky-change';

const NOON = Date.parse('2026-12-29T20:00:00Z');

const camera = new PerspectiveCamera();
camera.position.set(0, 20, 0);
camera.lookAt(0, 0, -20);
camera.updateMatrixWorld();
const view = { camera, reach: 30 };

describe('the rain', () => {
    it('is only fetched once it rains, and hidden when it stops', async () => {
        const load = vi.fn(async () => createRainfall);
        const rain = createRain(createUniforms(), load);
        rain.move(0.1, view, 0);
        expect(load).not.toHaveBeenCalled();
        rain.move(0.1, view, 0.5);
        await Promise.resolve();
        await Promise.resolve();
        rain.move(0.1, view, 0.5);
        expect(rain.object.visible).toBe(true);
        expect(rain.object.children).toHaveLength(1);
        rain.move(0.1, view, 0);
        expect(rain.object.visible).toBe(false);
    });

    it('stays put in the park while the camera only zooms', () => {
        const { object, move } = createRainfall(createUniforms());
        const { material } = object;
        if (!(material instanceof ShaderMaterial)) throw new Error('No rain');
        const { middle, passed } = material.uniforms;
        camera.position.set(400, 20, 0);
        move(0, view);
        const [from, at] = [passed?.value.clone(), middle?.value.clone()];
        move(0, { camera, reach: 29 });
        const moved = middle?.value.clone().sub(at).length() / 29;
        expect(passed?.value.clone().sub(from).length()).toBeCloseTo(moved);
        expect(moved).toBeLessThan(0.02);
    });
});

describe('the changing sky', () => {
    const [dry, wet] = [
        { cloud: 0, rain: 0, wet: 0 },
        { cloud: 1, rain: 1, wet: 1 },
    ];

    it('starts as it is, then follows the weather gradually until it gets there', () => {
        const change = createSkyChange();
        expect(change(dry, 0.016, false)).toEqual(dry);
        expect(change(wet, 0.016, false).rain).toBeLessThan(0.1);
        for (let i = 0; i < 300; i++) change(wet, 0.016, false);
        expect(change(wet, 0.016, false)).toEqual(wet);
    });

    it('changes at once for visitors who prefer less motion', () => {
        const change = createSkyChange();
        change(dry, 0.016, true);
        expect(change(wet, 0.016, true)).toEqual(wet);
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
