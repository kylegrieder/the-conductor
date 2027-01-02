import { Box3, DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addGrandCalifornian } from '../page/scene/grand-californian';
import { addFantasyRoof, NORTH_ROOF, SOUTH_ROOF } from '../page/scene/hotel-roofs';
import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';

describe('the conference centre of the Grand Californian', () => {
    it('stands nearly as high in the east as in the middle', () => {
        const pieces = createPieces({ windowed: true, rooted: true });
        addGrandCalifornian(pieces);
        const mesh = pieces.build(createUniforms());
        mesh.material = new MeshBasicMaterial({ side: DoubleSide });
        mesh.updateMatrixWorld(true);
        expect(new Box3().setFromObject(mesh).isEmpty()).toBe(false);
        const top = (x: number, z: number): number =>
            new Raycaster(new Vector3(x, 9, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
                ?.point.y ?? 0;
        for (const [x, z] of [
            [-35.5, 4.5],
            [-36.8, 5],
            [-36.8, 8],
        ] as const) {
            expect(top(x, z)).toBeGreaterThan(1);
            expect(top(x, z)).toBeLessThan(top(-39, z));
        }
    });
});

const heights = (add: (pieces: ReturnType<typeof createPieces>) => void): Set<number> => {
    const pieces = createPieces({ windowed: true, rooted: true });
    add(pieces);
    const mesh = pieces.build(createUniforms());
    mesh.updateMatrixWorld(true);
    mesh.material = new MeshBasicMaterial({ side: DoubleSide });
    const tops = new Set<number>();
    for (let along = -2.5; along <= 2.5; along += 0.1) {
        for (let across = -0.9; across <= 0.9; across += 0.1) {
            const ray = new Raycaster(new Vector3(along, 9, across), new Vector3(0, -1, 0));
            tops.add(Math.round((ray.intersectObject(mesh)[0]?.point.y ?? 0) * 100));
        }
    }
    return tops;
};

describe('the roofs of the hotel towers', () => {
    it('carry a walled yard with machines in it at the Fantasy Tower', () => {
        expect(heights((pieces) => addFantasyRoof(pieces.group(0, 0), 4.7)).size).toBeGreaterThan(
            3,
        );
    });

    it.each([NORTH_ROOF, SOUTH_ROOF])(
        'keep every fan of Pixar Place inside the edge',
        ({ fans, reach, half }) => {
            expect(fans.length).toBeGreaterThan(5);
            for (const [x, z] of fans) {
                expect(Math.abs(x)).toBeLessThan(reach);
                expect(Math.abs(z)).toBeLessThan(half);
            }
        },
    );
});
