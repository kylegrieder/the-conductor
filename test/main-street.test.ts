import { Box3, Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { HEIGHT_SCALE, buildingMesh } from '../page/scene/building-mesh';
import { createMainStreet, MAIN_STREET } from '../page/scene/main-street';
import { createUniforms } from '../page/scene/materials';
import { ring } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const blocks = RESORT.buildings.filter(({ style }) => style === 'backlot');
const names = MAIN_STREET.flatMap(({ fronts }) => fronts.map(({ name }) => name));

function distanceToWall(x: number, z: number): number {
    const gaps = blocks.flatMap(({ outline }) => {
        const corners = ring(outline);
        return corners.map((a, i) => {
            const b = corners[(i + 1) % corners.length] ?? a;
            const [dx, dz] = [b.x - a.x, b.y - a.y];
            const along = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
            const t = Math.min(1, Math.max(0, along));
            return Math.hypot(a.x + dx * t - x, a.y + dz * t - z);
        });
    });
    return Math.min(...gaps);
}

describe('Main Street', () => {
    it('stands every row of shops against a mapped wall', () => {
        const astray = MAIN_STREET.filter(({ from, to }) => {
            const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
            return distanceToWall(x, z) > 0.3;
        });
        expect(astray.map(({ fronts }) => fronts[0]?.name)).toEqual([]);
    });

    it('puts the shops in their real order from Town Square to the castle', () => {
        const order = (shops: readonly string[]) => shops.map((shop) => names.indexOf(shop));
        const west = order([
            'Emporium',
            'Crystal Arcade',
            'Fortuosity Shop',
            'Carnation Café',
            'Gibson Girl Ice Cream Parlor',
            'Penny Arcade',
            'Candy Palace',
            'Refreshment Corner',
        ]);
        const east = order([
            'Disney Showcase',
            'Magic Shop',
            '20th Century Music',
            'Main Street Cinema',
            'Disneyana',
            'Market House',
            'Disney Clothiers',
            'Crystal Arts',
            'Silhouette Studio',
            'Main Street Photo Supply',
        ]);
        for (const side of [west, east]) {
            expect(side).not.toContain(-1);
            expect(side).toEqual([...side].sort((a, b) => a - b));
        }
    });

    it('is one mesh, small enough for slower computers', () => {
        const street = createMainStreet(createUniforms());
        expect(street).toBeInstanceOf(Mesh);
        expect(street.geometry.getAttribute('position').count / 3).toBeLessThan(26_000);
        expect(new Box3().setFromObject(street).min.y).toBeGreaterThan(-0.1);
    });

    it('keeps the flat roofs behind the shops below the shopfronts', () => {
        const map = { ...RESORT, buildings: blocks, rocks: [], mesas: [] };
        const { positions } = buildingMesh(map, createRandom(1));
        const heights = positions.filter((_, i) => i % 3 === 1);
        expect(blocks.length).toBeGreaterThan(8);
        expect(Math.max(...heights)).toBeLessThanOrEqual(0.66 * HEIGHT_SCALE + 0.001);
    });
});

describe('buildings elsewhere', () => {
    it('keep their colours when another building changes', () => {
        const map = { ...RESORT, rocks: [], mesas: [] };
        const [, ...others] = map.buildings;
        const all = buildingMesh(map, createRandom(1)).colours;
        const fewer = buildingMesh({ ...map, buildings: others }, createRandom(1)).colours;
        expect(all.slice(-fewer.length)).toEqual(fewer);
    });
});
