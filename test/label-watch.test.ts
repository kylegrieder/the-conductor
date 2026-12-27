import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';

import { createLabelWatch } from '../page/scene/label-watch';

function setup() {
    const camera = new PerspectiveCamera();
    camera.position.set(0, 10, 10);
    camera.updateMatrixWorld();
    const watch = createLabelWatch();
    watch.moved(camera, [1, 2], null);
    return { camera, watch };
}

describe('the watch over the labels', () => {
    it('lets them be while nothing moves', () => {
        const { camera, watch } = setup();
        expect(watch.moved(camera, [1, 2], null)).toBe(false);
    });

    it('notices the camera moving, turning a wider lens, and a column growing', () => {
        const { camera, watch } = setup();
        camera.position.x += 0.01;
        camera.updateMatrixWorld();
        expect(watch.moved(camera, [1, 2], null)).toBe(true);
        camera.fov = 30;
        camera.updateProjectionMatrix();
        expect(watch.moved(camera, [1, 2], null)).toBe(true);
        expect(watch.moved(camera, [1, 2.1], null)).toBe(true);
        expect(watch.moved(camera, [1, 2.1], null)).toBe(false);
    });

    it('notices the focus moving, and being told that something else changed', () => {
        const { camera, watch } = setup();
        const button = {};
        expect(watch.moved(camera, [1, 2], button)).toBe(true);
        expect(watch.moved(camera, [1, 2], button)).toBe(false);
        watch.reset();
        expect(watch.moved(camera, [1, 2], button)).toBe(true);
    });
});
