import { describe, expect, it } from 'vitest';

import type { ResortMap } from '../page/map/types';
import { KITS, kitFor, WALL } from '../page/scene/architecture';
import { buildingMesh, roofUnits } from '../page/scene/building-mesh';
import { contains, ring, ringArea, ringCentre } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';

const box = (x: number, z: number, w: number, d: number) => [
    x,
    z,
    x + w,
    z,
    x + w,
    z + d,
    x,
    z + d,
];
const mesh = (building: ResortMap['buildings'][number]) =>
    buildingMesh({ ...RESORT, buildings: [building], rocks: [], mesas: [] }, createRandom(2));
const patterns = ({ walls }: ReturnType<typeof mesh>) =>
    new Set(walls.filter((_, i) => i % 3 === 1));
const colours = ({ colours: list }: ReturnType<typeof mesh>) =>
    new Set(Array.from({ length: list.length / 3 }, (_, i) => list.slice(i * 3, i * 3 + 3).join()));

describe('architecture kits', () => {
    it('gives neighbouring lands walls of their own', () => {
        const themed = Object.values(KITS).filter((kit) => kit !== KITS.plain);
        expect(themed.every(({ walls }) => walls.length > 1)).toBe(true);
        expect(KITS.street.pattern).toBe(WALL.victorian);
        expect(KITS.fantasy.pattern).toBe(WALL.halfTimber);
        expect(KITS.orleans.pattern).toBe(WALL.lace);
        expect(KITS.tomorrow.pattern).toBe(WALL.ribs);
        expect(KITS.galaxy.pattern).toBe(WALL.outpost);
    });

    it('dresses a building in the pattern of its land', () => {
        expect(patterns(mesh({ height: 0.8, outline: box(-2, -18, 1.2, 1) }))).toContain(
            WALL.victorian,
        );
        expect(patterns(mesh({ height: 0.8, outline: box(-20, -65, 1.2, 1) }))).toContain(
            WALL.outpost,
        );
    });

    it('splits a long Main Street wall into differently painted shopfronts', () => {
        const long = colours(mesh({ height: 0.8, outline: box(-3, -20, 1, 6) }));
        expect(long.size).toBeGreaterThan(5);
    });

    it('covers a rambling themed block with many small roofs', () => {
        const outline = [-4, -52, 2, -52, 2, -50, -2, -50, -2, -47, -4, -47];
        const { positions } = mesh({ height: 0.8, outline });
        const heights = positions.filter((_, i) => i % 3 === 1);
        const peaks = heights.filter((y) => y > 1.15);
        expect(peaks.length).toBeGreaterThan(24);
        const inside = positions.filter((_, i) => i % 3 === 0);
        expect(Math.min(...inside)).toBeGreaterThan(-4.2);
        expect(Math.max(...inside)).toBeLessThan(2.2);
    });

    it('keeps air conditioners off themed roofs', () => {
        const themed = { height: 0.8, outline: box(-4, -20, 3, 5) };
        const shed = { height: 1, outline: box(-26, -15, 7, 7) };
        const units = (building: ResortMap['buildings'][number]) =>
            roofUnits({ ...RESORT, buildings: [building] }, createRandom(1)).length;
        expect(units(themed)).toBe(0);
        expect(units(shed)).toBeGreaterThan(0);
    });

    it('leaves show buildings backstage plain and windowless', () => {
        const shed = mesh({ height: 1, outline: box(-26, -15, 7, 7) });
        expect([...patterns(shed)].every((id) => id === 0 || id === WALL.ribs)).toBe(true);
    });

    it('lets a well-known building override its land', () => {
        const small = kitFor('smallworld', 'fantasy');
        expect(small).not.toBe(KITS.fantasy);
        expect(RESORT.buildings.some(({ style }) => style === 'smallworld')).toBe(true);
    });

    it.each([
        ['Roger Rabbit’s Car Toon Spin', 8.74, -68.75],
        ['the Little Mermaid', -23.2, 31.2],
    ])('dresses %s as part of its land', (_, x, z) => {
        const attraction = RESORT.buildings.find(({ outline }) => {
            const { x: middle, y } = ringCentre(ring(outline));
            return ringArea(ring(outline)) > 15 && Math.hypot(middle - x, y - z) < 0.3;
        });
        if (!attraction) throw new Error('Not on the map');
        const zone = createZones(RESORT).zoneAt(x, z);
        const { largest } = kitFor(attraction.style, zone);
        expect(ringArea(ring(attraction.outline))).toBeLessThan(largest);
    });

    it('maps no unstyled roof twice at one height, which would flicker', () => {
        const solid = RESORT.buildings.filter(({ style }) => style !== 'canopy');
        const twice = solid.filter(({ height, outline, style }) => {
            const corners = ring(outline);
            const middle = ringCentre(corners);
            const inner = [middle, ...corners.map((corner) => corner.clone().lerp(middle, 0.15))];
            return solid.some(
                (other) =>
                    !style &&
                    other.outline !== outline &&
                    other.height === height &&
                    !other.holes &&
                    ringArea(ring(other.outline)) >= ringArea(corners) &&
                    inner.every(({ x, y }) => contains(ring(other.outline), x, y)),
            );
        });
        expect(twice.map(({ outline }) => outline.slice(0, 2))).toEqual([]);
    });
});
