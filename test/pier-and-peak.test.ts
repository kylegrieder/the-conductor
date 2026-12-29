import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { waterGeometry } from '../page/scene/ground';
import { METRE } from '../page/scene/levels';
import { createUniforms } from '../page/scene/materials';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const land = sceneryOf(createWaterfront(RESORT, createUniforms()));
const roofAt = (x: number, z: number) =>
    (firstHit(land, new Vector3(x, 20, z), new Vector3(0, -1, 0), 20)?.y ?? 0) / METRE;

describe('the roofs of the waterfront', () => {
    it.each([
        ["the Mermaid's hall", -20.6, 31.2, 7.6],
        ["the Mermaid's higher hall", -24.6, 30.8, 9.6],
        ["the Mermaid's barrel roof", -22.42, 32.5, 11.8],
        ["the bakery's halls", -8.54, 34.08, 9.7],
        ["the cannery's hall", -12.66, 40.02, 4.8],
        ["the Trattoria's ridge", -9.3, 28.6, 9.2],
    ])('stand as high as surveyed over %s', (_, x, z, metres) => {
        expect(Math.abs(roofAt(x, z) - metres)).toBeLessThan(0.6);
    });
});

describe('Paradise Bay', () => {
    const water = waterGeometry(RESORT);
    const [position, tint] = [water.getAttribute('position'), water.getAttribute('tint')];
    // The tints of the triangles that cover a point of the water.
    const tintsAt = (x: number, z: number) => {
        const corners = water.index?.array ?? [];
        const side = (a: number, b: number) =>
            Math.sign(
                (position.getX(b) - position.getX(a)) * (z - position.getZ(a)) -
                    (position.getZ(b) - position.getZ(a)) * (x - position.getX(a)),
            );
        return Array.from({ length: corners.length / 3 }, (__, i) => i * 3).flatMap((i) => {
            const [a = 0, b = 0, c = 0] = [corners[i], corners[i + 1], corners[i + 2]];
            const sides = new Set([side(a, b), side(b, c), side(c, a)]);
            return sides.size === 1 ? [[tint.getX(a), tint.getY(a), tint.getZ(a)]] : [];
        });
    };

    it('is a dark grey-green', () => {
        const [[r = 1, g = 1, b = 1] = []] = tintsAt(-19.5, 39.5);
        expect(Math.max(r, g, b)).toBeLessThan(0.06);
        expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.02);
    });

    it("shows the show's platform as one field of its own", () => {
        const field = tintsAt(-25.9, 41.1);
        expect(field).toHaveLength(1);
        expect(field).not.toEqual(tintsAt(-19.5, 39.5));
    });
});

describe('the trees of the west', () => {
    const trees = plants(RESORT, createRandom(7)).filter(({ kind }) => kind !== 'shrub');
    const within = (west: number, east: number, north: number, south: number) =>
        trees.filter(({ x, z }) => x > west && x < east && z > north && z < south);

    it('cover Grizzly Peak and Redwood Creek like a forest', () => {
        expect(within(-21.6, -5, 13.4, 27).length).toBeGreaterThan(180);
        expect(within(-27.4, -21.6, 20.4, 28).length).toBeGreaterThan(25);
    });

    it('are hardly ever palms behind Paradise Gardens', () => {
        const palms = within(-45, -26, 24.4, 40).filter(({ kind }) => kind === 'palm');
        expect(palms.length).toBeLessThan(8);
    });
});
