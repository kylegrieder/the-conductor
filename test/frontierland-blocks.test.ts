import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { FRONTIER_TREES } from '../page/scene/frontier-trees';
import { frontierlandFootprints, SHOOTING } from '../page/scene/frontierland';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { addRancho, ranchoRoofs } from '../page/scene/rancho-zocalo';
import { createRandom } from '../page/scene/random';
import { addShootingBlock, shootingFootprint } from '../page/scene/shooting-gallery';
import { RESORT } from './map-fixture';

const built = (add: (pieces: ReturnType<typeof createPieces>) => void) => {
    const pieces = createPieces({ windowed: true, rooted: true });
    add(pieces);
    return pieces.build(createUniforms());
};

describe('Rancho del Zocalo', () => {
    it('has shade cloth that faces the sky', () => {
        const mesh = built(addRancho);
        const { position, normal } = mesh.geometry.attributes;
        const [spot, out] = [new Vector3(), new Vector3()];
        const cloth = ring(ranchoRoofs()[0] ?? []);
        const facing: number[] = [];
        for (let i = 0; position && normal && i < position.count; i++) {
            spot.fromBufferAttribute(position, i);
            out.fromBufferAttribute(normal, i);
            const isCloth = Math.abs(out.y) > 0.9 && Math.abs(spot.y - 0.6) < 0.001;
            if (isCloth && contains(cloth, spot.x, spot.z * 0.999)) facing.push(out.y);
        }
        expect(facing.length).toBeGreaterThan(0);
        expect(Math.min(...facing)).toBeGreaterThan(0);
    });

    it('lets no tree grow through its cloth', () => {
        const cloth = ring(ranchoRoofs()[0] ?? []);
        const through = plants(RESORT, createRandom(7)).filter(({ x, z }) => contains(cloth, x, z));
        expect(through).toEqual([]);
    });
});

describe('the Shootin’ Exposition', () => {
    it('stands under one low flat roof', () => {
        const { max } = new Box3().setFromObject(built(addShootingBlock));
        expect(max.y).toBeLessThan(0.75);
        expect(frontierlandFootprints()).toContainEqual(shootingFootprint());
    });

    it('is open to the street in front of its targets', () => {
        const hall = ring(shootingFootprint());
        const [sin, cos] = [Math.sin(SHOOTING.turn), Math.cos(SHOOTING.turn)];
        for (const along of [-0.5, -0.25, 0, 0.25, 0.5])
            for (const out of [0.28, 0.35, 0.44]) {
                const x = SHOOTING.x + along * cos + out * sin;
                const z = SHOOTING.z - along * sin + out * cos;
                expect({ along, out, walled: contains(hall, x, z) }).toEqual({
                    along,
                    out,
                    walled: false,
                });
            }
    });
});

describe('the trees of Frontierland', () => {
    it('stand clear of its buildings', () => {
        const blocks = frontierlandFootprints().map(ring);
        const inside = FRONTIER_TREES.filter(([x, z]) => blocks.some((b) => contains(b, x, z)));
        expect(inside).toEqual([]);
    });
});
