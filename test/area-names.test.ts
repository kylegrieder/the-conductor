import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { nameOrTower, towerOn } from '../page/scene/area-names';
import { touched } from '../page/scene/label-places';

const SCREEN = { width: 400, height: 800 };

function cameraAt(z: number): PerspectiveCamera {
    const camera = new PerspectiveCamera(40, SCREEN.width / SCREEN.height, 1, 1000);
    camera.position.set(0, 60, z);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    return camera;
}

describe('where a land can be tapped', () => {
    const tower = towerOn(cameraAt(60), SCREEN, new Vector3(0, 0, 0), 6);

    it('is its tower, from the top down to the ground', () => {
        expect(tower?.bottom).toBeCloseTo(400);
        expect(tower?.top).toBeLessThan(380);
    });

    it('is still its tower where there is no room for its name', () => {
        const areas = [nameOrTower(undefined, tower)];
        expect(touched({ x: 205, y: 390 }, areas)).toBe(0);
        expect(touched({ x: 320, y: 390 }, areas)).toBe(-1);
    });

    it('takes in both the name and the tower where both are there', () => {
        const name = { left: 150, right: 250, top: 300, bottom: 340 };
        expect(nameOrTower(name, tower)).toEqual({ ...name, bottom: tower?.bottom });
    });

    it('is nowhere without a tower or a name, or with the tower behind the camera', () => {
        expect(nameOrTower(undefined, undefined)).toBeUndefined();
        expect(towerOn(cameraAt(60), SCREEN, new Vector3(0, 0, 0), 0)).toBeUndefined();
        expect(towerOn(cameraAt(60), SCREEN, new Vector3(0, 0, 400), 6)).toBeUndefined();
    });
});
