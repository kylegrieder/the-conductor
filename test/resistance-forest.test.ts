import { Box3, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { walkers } from '../page/scene/crowd-plan';
import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { toEdge } from '../page/scene/plain-walls';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { addResistanceForest, A_WING, CARTS } from '../page/scene/resistance-forest';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const pieces = createPieces();
addResistanceForest(pieces);
const scenery = sceneryOf(pieces.build(createUniforms()));
const topAt = (x: number, z: number) =>
    firstHit(scenery, new Vector3(x, 3, z), new Vector3(0, -1, 0), 3)?.y ?? 0;

describe('the Resistance’s forest', () => {
    it('shelters the gift shop under two green canopies', () => {
        expect(CARTS).toHaveLength(2);
        for (const { x, z } of CARTS) {
            const near = [-0.2, 0, 0.2].flatMap((a) =>
                [-0.2, 0, 0.2].map((b) => topAt(x + a, z + b)),
            );
            expect(Math.max(...near)).toBeGreaterThan(0.28);
        }
    });

    it('has the A-wing beside the plaza, and the orange X-wing by the cliff', () => {
        expect(topAt(A_WING.x, A_WING.z)).toBeGreaterThan(0.2);
        const orange = RESORT.props.find(({ kind }) => kind === 'orangexwing');
        expect(orange?.z).toBeLessThan(-55);
        const [x = 0, z = 0] = [orange?.x, orange?.z];
        const over = plants(RESORT, createRandom(7)).filter(
            (tree) => tree.kind !== 'shrub' && Math.hypot(tree.x - x, tree.z - z) < 0.5,
        );
        expect(over).toEqual([]);
    });

    it('is thick with trees, which leave the plaza open', () => {
        const box = new Box3(new Vector3(-39.5, 0, -58), new Vector3(-31.5, 9, -48.5));
        const trees = plants(RESORT, createRandom(7)).filter(
            ({ kind, x, z, size }) =>
                kind !== 'shrub' && size > 0.4 && box.containsPoint(new Vector3(x, 1, z)),
        );
        expect(trees.length).toBeGreaterThan(45);
        for (const { x, z } of [...CARTS, A_WING])
            expect(trees.every((tree) => Math.hypot(tree.x - x, tree.z - z) > 0.5)).toBe(true);
    });

    it('keeps guests from walking through the carts and the A-wing', () => {
        const people = walkers(RESORT, createRandom(13), 6000);
        const inside = people.filter(({ from, to }) => {
            const walk = [new Vector2(...from), new Vector2(...to)] as const;
            return [...CARTS, A_WING].some(({ x, z }) => toEdge(x, z, walk) < 0.28);
        });
        expect(inside).toEqual([]);
    });
});
