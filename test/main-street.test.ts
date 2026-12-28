import { Box3, Color, Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { HEIGHT_SCALE, buildingMesh, roofUnits } from '../page/scene/building-mesh';
import { HUB, onHubBrick } from '../page/scene/hub-paving';
import { createMainStreet, MAIN_STREET } from '../page/scene/main-street';
import { STREET_UNITS } from '../page/scene/main-street-roofs';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { CAR_LANE, RAILS } from '../page/scene/street-route';
import { TERRACE_SPOTS } from '../page/scene/street-terraces';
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

    it('turns every row to face the street, with its block behind it', () => {
        const backwards = MAIN_STREET.filter(({ from, to, side = 'left' }) => {
            const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
            const back = ((side === 'left' ? 1 : -1) * 0.3) / Math.hypot(dx, dz);
            const [x, z] = [(from[0] + to[0]) / 2 + dz * back, (from[1] + to[1]) / 2 - dx * back];
            return !blocks.some(({ outline }) => contains(ring(outline), x, z));
        });
        expect(backwards.map(({ fronts }) => fronts[0]?.name)).toEqual([]);
    });

    it('keeps rooftop machinery behind the shopfronts', () => {
        const units = roofUnits({ ...RESORT, buildings: blocks }, createRandom(7));
        const gaps = units.map(({ at, size }) => {
            return distanceToWall(at[0], at[2]) - Math.max(size[0], size[2]) / 2;
        });
        expect(units.length).toBeGreaterThan(5);
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(0.36);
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
    it('differ in colour from their neighbours', () => {
        const row = Array.from({ length: 12 }, (_, i) => {
            const z = -74 + i * 0.5;
            const outline = [-0.4, z, 0, z, 0, z + 0.3, -0.4, z + 0.3];
            const map = { ...RESORT, buildings: [{ height: 0.4, outline }], rocks: [], mesas: [] };
            const [red = 0, green = 0, blue = 0] = buildingMesh(map, createRandom(1)).colours;
            return Math.round(new Color(red, green, blue).getHSL({ h: 0, s: 0, l: 0 }).h * 12);
        });
        expect(new Set(row).size).toBeGreaterThan(2);
    });

    it('keep their colours when another building changes', () => {
        const map = { ...RESORT, rocks: [], mesas: [] };
        const [, ...others] = map.buildings;
        const all = buildingMesh(map, createRandom(1)).colours;
        const fewer = buildingMesh({ ...map, buildings: others }, createRandom(1)).colours;
        expect(all.slice(-fewer.length)).toEqual(fewer);
    });
});

describe('the aerial details of Main Street', () => {
    it('stands every rooftop unit on a roof of its own height', () => {
        const astray = STREET_UNITS.filter(([high, [x, z, wide, deep]]) =>
            [-1, 1].some((i) =>
                [-1, 1].some((k) => {
                    const [cx, cz] = [x + (i * wide) / 2, z + (k * deep) / 2];
                    return !blocks.some(
                        ({ outline, height }) =>
                            contains(ring(outline), cx, cz) &&
                            Math.abs(Math.min(height, 0.66) * HEIGHT_SCALE - high) < 0.005,
                    );
                }),
            ),
        );
        expect(astray.map(([, unit]) => unit.slice(0, 2).join(','))).toEqual([]);
    });

    it('keeps the parasols out of the walls and off the road', () => {
        const road = [RAILS, CAR_LANE].flatMap((curve) => curve.getSpacedPoints(500));
        const astray = TERRACE_SPOTS.filter(
            ({ x, z, size }) =>
                RESORT.buildings.some(({ outline }) => contains(ring(outline), x, z)) ||
                road.some((at) => Math.hypot(at.x - x, at.z - z) < 0.16 + size),
        );
        expect(astray.map(({ x, z }) => `${x},${z}`)).toEqual([]);
    });

    it('keeps plants off the brick of the hub, and tree crowns off the parasols', () => {
        const astray = [7, 21, 42].flatMap((seed) =>
            plants(RESORT, createRandom(seed)).filter(({ kind, x, z, size }) => {
                const crown = kind === 'round' ? size * 0.5 : 0;
                return (
                    onHubBrick(x, z) ||
                    TERRACE_SPOTS.some((spot) => Math.hypot(spot.x - x, spot.z - z) < crown)
                );
            }),
        );
        expect(astray.map(({ kind, x, z }) => `${kind} ${x},${z}`)).toEqual([]);
    });

    it('runs the rails round the hub in a circle', () => {
        const hub = RAILS.getSpacedPoints(800).filter(({ z }) => z < -32);
        const gaps = hub.map(({ x, z }) => Math.hypot(x - HUB.x, z - HUB.z));
        expect(hub.length).toBeGreaterThan(50);
        expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.05);
    });
});
