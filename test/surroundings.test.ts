import { InstancedMesh, Mesh, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { moved, WHOLE_RESORT } from '../page/scene/camera';
import { createUniforms } from '../page/scene/materials';
import { contains, ring, ringCentre } from '../page/scene/outline';
import { createSurroundings } from '../page/scene/surroundings';
import { FULLY_PAINTED, surroundingTrees } from '../page/scene/surrounding-spots';
import { RESORT } from './map-fixture';

const { surroundings, buildings, trees } = RESORT;
const centres = surroundings.buildings.map(({ outline }) => ringCentre(ring(outline)));

const boundsOf = (object: Object3D) => {
    const [xs, zs]: [number[], number[]] = [[], []];
    object.traverse((part) => {
        if (!(part instanceof Mesh) || part instanceof InstancedMesh) return;
        const position = part.geometry.getAttribute('position');
        for (let i = 0; i < position.count; i++) {
            xs.push(position.getX(i));
            zs.push(position.getZ(i));
        }
    });
    const span = (list: readonly number[]) =>
        list.reduce<readonly [number, number]>(
            ([low, high], n) => [Math.min(low, n), Math.max(high, n)],
            [0, 0],
        );
    return { x: span(xs), z: span(zs) };
};

describe('the surroundings of the resort', () => {
    it('are kept apart from the parks, which stay as they were', () => {
        const inside = centres.filter(({ x, y }) => x > -52 && x < 36 && y > -80 && y < 62);
        expect(inside).toEqual([]);
        expect(buildings).toHaveLength(491);
        expect(trees).toHaveLength(6646);
    });

    it('reach past the hotels, the parking structures and the streets on every side', () => {
        expect(centres.some(({ x }) => x < -88)).toBe(true);
        expect(centres.some(({ x }) => x > 45)).toBe(true);
        expect(centres.some(({ y }) => y < -85)).toBe(true);
        expect(centres.some(({ y }) => y > 66)).toBe(true);
    });

    it('have the trams run from the parking structures to the Esplanade', () => {
        const { tramway } = surroundings;
        const xs = tramway.filter((_, i) => i % 2 === 0);
        const zs = tramway.filter((_, i) => i % 2 === 1);
        expect(Math.min(...xs)).toBeLessThan(-60);
        expect(Math.max(...xs)).toBeGreaterThan(-14);
        expect(Math.min(...zs)).toBeLessThan(-60);
        expect(Math.max(...zs)).toBeGreaterThan(0.5);
    });

    it('lie on ground that covers the faded edge of the painted parks', () => {
        const { x, z } = boundsOf(createSurroundings(RESORT, createUniforms()).object);
        expect(x[0]).toBeLessThan(-100);
        expect(x[1]).toBeGreaterThan(55);
        expect(z[0]).toBeLessThan(-95);
        expect(z[1]).toBeGreaterThan(75);
        expect(FULLY_PAINTED.x0).toBeGreaterThan(-52);
        expect(FULLY_PAINTED.x1).toBeLessThan(36);
    });

    it('grow no tree through a building', () => {
        const outlines = surroundings.buildings.map(({ outline }) => ring(outline));
        const inside = surroundingTrees(RESORT).filter(({ x, z }) =>
            outlines.some((corners) => contains(corners, x, z)),
        );
        expect(inside).toEqual([]);
        expect(surroundingTrees(RESORT).length).toBeGreaterThan(1200);
    });

    it('can all be looked at', () => {
        const far = (dx: number, dy: number) =>
            Array.from({ length: 60 }).reduce<typeof WHOLE_RESORT>(
                (orbit) => moved(orbit, { kind: 'pan', dx, dy }),
                { ...WHOLE_RESORT, turn: 0 },
            );
        expect(far(1, 0).x).toBeLessThan(-80);
        expect(far(-1, 0).x).toBeGreaterThan(40);
    });
});
