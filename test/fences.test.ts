import { Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { Flat } from '../page/map/types';
import { chartCourse } from '../page/scene/boat-course';
import { ROUTES } from '../page/scene/boat-routes';
import { BUS_ROUTES } from '../page/scene/bus-routes';
import { createFences } from '../page/scene/fences';
import { createUniforms } from '../page/scene/materials';
import { points, segments } from '../page/scene/outline';
import { PROGRAMMES } from '../page/scene/parade-route';
import { outsideUnderpass } from '../page/scene/underpass';
import { RESORT } from './map-fixture';

const mesh = createFences(RESORT, createUniforms());
mesh.updateMatrixWorld(true);
const pieces = RESORT.fences.flatMap(({ line }) => segments(line));
const apart = (x: number, z: number) =>
    Math.min(
        ...pieces.map(([a, b]) => {
            const [dx, dz] = [b.x - a.x, b.y - a.y];
            const along = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
            const share = Math.min(1, Math.max(0, along));
            return Math.hypot(a.x + dx * share - x, a.y + dz * share - z);
        }),
    );
const crosses = (from: readonly [number, number], to: readonly [number, number]) => {
    const [start, end] = [new Vector3(from[0], 0.15, from[1]), new Vector3(to[0], 0.15, to[1])];
    const ray = new Raycaster(start, end.clone().sub(start).normalize(), 0, start.distanceTo(end));
    return ray.intersectObject(mesh).length > 0;
};

describe('the fences of the parks', () => {
    it('part Avengers Campus from the yard behind the Cozy Cone Motel', () => {
        // Between the Sanctum and the warehouse, and from the walk to Cars Land into the yard
        expect(crosses([8.2, 31], [6.8, 31.9])).toBe(true);
        expect(crosses([7.3, 33.3], [6, 33])).toBe(true);
    });

    // Every spot along some lines, not only their corners.
    const along = (lines: readonly Flat[]) =>
        lines.flatMap(segments).flatMap(([from, to]) => {
            const count = Math.max(1, Math.ceil(from.distanceTo(to) / 0.15));
            return Array.from({ length: count + 1 }, (_, i) => from.clone().lerp(to, i / count));
        });
    const blocked = (lines: readonly Flat[], half: number) =>
        along(lines)
            .filter(({ x, y }) => apart(x, y) < half)
            .map(({ x, y }) => [+x.toFixed(1), +y.toFixed(1)]);

    it('leave every path open', () => {
        expect(blocked(RESORT.paths, 0.2)).toEqual([]);
        expect(blocked(RESORT.surroundings.paths, 0.12)).toEqual([]);
    });

    it('stand clear of the parades, the buses, the trams and the trains', () => {
        const parades = PROGRAMMES.map(({ curve }) =>
            curve.getSpacedPoints(400).flatMap(({ x, z }) => [x, z]),
        );
        const buses = BUS_ROUTES.map(({ off }) => off.flat());
        const { tramway } = RESORT.surroundings;
        expect(blocked([...parades, ...buses, tramway, RESORT.railroad], 0.15)).toEqual([]);
    });

    it('cross no road that cars drive on', () => {
        const streets = RESORT.streets.flatMap(({ line }) =>
            outsideUnderpass(points(line)).map((part) => part.flatMap(({ x, y }) => [x, y])),
        );
        expect(blocked([...streets, ...RESORT.surroundings.roads], 0.2)).toEqual([]);
    });

    it('keep out of the water that boats ride on', () => {
        const hit = Object.values(ROUTES).flatMap((route) => {
            const course = chartCourse(route);
            return Array.from({ length: 800 }, (_, i) =>
                course.pointAt((i / 800) * course.length, new Vector3()),
            ).filter(({ x, y, z }) => y < 0.1 && apart(x, z) < 0.08);
        });
        expect(hit.map(({ x, z }) => [+x.toFixed(1), +z.toFixed(1)])).toEqual([]);
    });

    it('cost little to draw', () => {
        const { geometry } = mesh;
        const count = geometry.index?.count ?? geometry.getAttribute('position').count;
        expect(count / 3).toBeLessThan(28_000);
    });
});
