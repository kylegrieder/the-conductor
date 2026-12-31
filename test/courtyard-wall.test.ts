import { Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createFences } from '../page/scene/fences';
import { createUniforms } from '../page/scene/materials';
import { extent, points } from '../page/scene/outline';
import { createWalkways } from '../page/scene/walkways';
import { RESORT } from './map-fixture';

// Between World of Disney and the wing of the Grand Californian to the west of it
const inGap = (x: number) => x > -26.4 && x < -24.4;
const WALL_Z = 7.25;

describe("the wall between Downtown Disney and the Grand Californian's courtyard", () => {
    it('closes the gap from one building to the other', () => {
        const walls = RESORT.fences
            .map(({ line }) => extent(points(line)))
            .filter(({ z0, z1 }) => Math.abs(z0 - WALL_Z) < 0.1 && Math.abs(z1 - WALL_Z) < 0.1);
        expect(walls.some(({ x0, x1 }) => x0 < -26.2 && x1 > -24.6)).toBe(true);
    });

    it('stands taller and thicker than the other walls', () => {
        const mesh = createFences(RESORT, createUniforms());
        mesh.updateMatrixWorld(true);
        const hits = (from: Vector3, way: Vector3) =>
            new Raycaster(from, way).intersectObject(mesh).map(({ point }) => point);
        const [top] = hits(new Vector3(-25.4, 2, WALL_Z), new Vector3(0, -1, 0));
        const [north] = hits(new Vector3(-25.4, 0.2, 6.9), new Vector3(0, 0, 1));
        const [south] = hits(new Vector3(-25.4, 0.2, 7.6), new Vector3(0, 0, -1));
        expect(top?.y).toBeGreaterThan(0.4);
        expect((south?.z ?? 0) - (north?.z ?? 0)).toBeCloseTo(0.09, 2);
    });

    it('has no way for guests across it', () => {
        const { at, links } = createWalkways(RESORT, () => 1);
        const across = links.flatMap((ways, from) =>
            ways.flatMap(({ to }) => {
                const [a, b] = [at[from], at[to]];
                if (!a || !b || !inGap(a.x) || !inGap(b.x)) return [];
                return a.y < WALL_Z && b.y > WALL_Z ? [`${a.x},${a.y} to ${b.x},${b.y}`] : [];
            }),
        );
        expect(across).toEqual([]);
    });

    it('leaves the courtyard its own path', () => {
        const near = RESORT.paths.flat().filter((_, i, all) => {
            const [x = 0, z = 0] = [all[i], all[i + 1]];
            return i % 2 === 0 && x > -31.5 && x < -25 && z > 8 && z < 10;
        });
        expect(near.length).toBeGreaterThan(4);
    });
});
