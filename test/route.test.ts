import { Mesh, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { createRoute } from '../page/scene/route';
import { RESORT } from './map-fixture';

const [a, b, c] = RESORT.rides.map(({ id }) => id) as [string, string, string];

function setup(calm = false) {
    const uniforms = createUniforms();
    const { object, show } = createRoute(RESORT, uniforms, new Map([[a, 3]]), calm);
    const mesh = object as Mesh;
    const along = () => [...(mesh.geometry.getAttribute('along')?.array ?? [])];
    return { uniforms, mesh, show, along };
}

describe('the route', () => {
    it('draws nothing until there are two rides to join', () => {
        const { mesh, show } = setup();
        expect(mesh.visible).toBe(false);
        for (const rides of [[], [a], [a, a], [a, 'no-such-ride']]) {
            show(rides);
            expect(mesh.visible).toBe(false);
        }
    });

    it('hops between the rides in one mesh, measured in the direction of travel', () => {
        const { mesh, show, along } = setup();
        show([a, b]);
        const oneLeg = along();
        show([a, b, c]);
        expect(mesh.visible).toBe(true);
        expect(mesh.children).toHaveLength(0);
        expect(along().length).toBe(oneLeg.length * 2);
        expect(oneLeg[0]).toBe(0);
        expect(Math.min(...along().slice(oneLeg.length))).toBeCloseTo(Math.max(...oneLeg));
    });

    it('arches above both ends', () => {
        const { mesh, show } = setup();
        show([a, b]);
        mesh.geometry.computeBoundingBox();
        expect(mesh.geometry.boundingBox?.max.y).toBeGreaterThan(5);
    });

    it('lets go of the old arcs when the route changes', () => {
        const { mesh, show } = setup();
        show([a, b]);
        const dispose = vi.spyOn(mesh.geometry, 'dispose');
        show([b, c]);
        expect(dispose).toHaveBeenCalledOnce();
    });

    it('moves its light with the clock, and holds it still when motion is reduced', () => {
        const clockOf = ({ mesh }: ReturnType<typeof setup>) =>
            (mesh.material as ShaderMaterial).uniforms.time;
        const moving = setup();
        expect(clockOf(moving)).toBe(moving.uniforms.time);
        const still = setup(true);
        expect(clockOf(still)).not.toBe(still.uniforms.time);
    });
});
