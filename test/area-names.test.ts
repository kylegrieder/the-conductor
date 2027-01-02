import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { landTouched } from '../page/scene/area-names';
import { LAND_SPOTS } from '../page/scene/land-waits';

const SCREEN = { width: 1200, height: 800 };
const HEIGHT = 6;
const LAND = 'Tomorrowland';
const spot = LAND_SPOTS.find(({ id }) => id === LAND) ?? { x: 0, z: 0 };

// Looks at a place well to the left of the land, whose tower then leans to the right.
const camera = new PerspectiveCamera(40, SCREEN.width / SCREEN.height, 1, 1000);
camera.position.set(spot.x - 20, 37, spot.z + 47);
camera.lookAt(spot.x - 20, 0, spot.z);
camera.updateMatrixWorld();

function pointOn(share: number, right = 0) {
    const at = new Vector3(spot.x, HEIGHT * share, spot.z).project(camera);
    return {
        x: ((at.x + 1) * SCREEN.width) / 2 + right,
        y: ((1 - at.y) * SCREEN.height) / 2,
    };
}
const towers = (id: string) => (id === LAND ? HEIGHT : 0);
const touch = (share: number, right = 0, exactly = false) =>
    landTouched(pointOn(share, right), camera, SCREEN, towers, exactly)?.name;

describe('the tower of a land', () => {
    it('can be tapped all the way up, however it leans on the screen', () => {
        expect(pointOn(1).x - pointOn(0).x).toBeGreaterThan(20);
        for (const share of [0, 0.5, 1]) expect(touch(share, 0, true)).toBe(LAND);
    });

    it('forgives a finger that just misses, unless it must be exact', () => {
        expect(touch(0.5, 28)).toBe(LAND);
        expect(touch(0.5, 28, true)).toBeUndefined();
        expect(touch(0.5, 150)).toBeUndefined();
    });

    it('cannot be tapped while it is not there', () => {
        expect(landTouched(pointOn(0.5), camera, SCREEN, () => 0, false)).toBeUndefined();
    });
});
