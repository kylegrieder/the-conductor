import { Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { BUS_ROUTES } from '../page/scene/bus-routes';
import { createFences } from '../page/scene/fences';
import { createUniforms } from '../page/scene/materials';
import { points, segments } from '../page/scene/outline';
import { PARADE_WAY } from '../page/scene/parade-route';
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

    it('leave every path open', () => {
        const shut = RESORT.paths.flatMap(points).filter(({ x, y }) => apart(x, y) < 0.2);
        expect(shut.map(({ x, y }) => [x, y])).toEqual([]);
    });

    it('stand clear of the parades and the buses', () => {
        const ways = [...PARADE_WAY, ...BUS_ROUTES.flatMap(({ off }) => off)];
        expect(ways.filter(([x, z]) => apart(x, z) < 0.15)).toEqual([]);
    });

    it('cost little to draw', () => {
        const { geometry } = mesh;
        const count = geometry.index?.count ?? geometry.getAttribute('position').count;
        expect(count / 3).toBeLessThan(60_000);
    });
});
