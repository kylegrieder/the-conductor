import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { FANTASYLAND_TREES } from '../page/scene/fantasyland-trees';
import { createUniforms } from '../page/scene/materials';
import { contains, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { roadPoints } from '../page/scene/racers-road';
import { createRandom } from '../page/scene/random';
import { LITTLE_LINE } from '../page/scene/storybook';
import { addNameBeds, addQuilt, NAME_BEDS, QUILT_STRIPS } from '../page/scene/storybook-beds';
import { RESORT } from './map-fixture';

const line = roadPoints(LITTLE_LINE, 0.1).map(({ at }) => at);

describe('the quilt of Storybook Land', () => {
    it('faces the sky, below the high track', () => {
        const pieces = createPieces({ windowed: true, rooted: true });
        addQuilt(pieces.group(0, 0));
        const mesh = pieces.build(createUniforms());
        expect(new Box3().setFromObject(mesh).max.y).toBeLessThan(0.45);
        const { normal } = mesh.geometry.attributes;
        const out = new Vector3();
        for (let i = 0; normal && i < normal.count; i++) {
            expect(out.fromBufferAttribute(normal, i).y).toBeGreaterThan(-0.01);
        }
    });

    it('leaves the low track clear', () => {
        for (const { west, east, back, front } of QUILT_STRIPS) {
            const under = line.filter(
                ({ x, y, z }) => y < 0.3 && x > west && x < east && z > back[1] && z < front[1],
            );
            expect(under).toEqual([]);
        }
    });
});

describe('the names planted in flowers', () => {
    it.each([1, 2, 3, 5, 7, 11, 1955])('are never hidden by a bush, scattered as %i', (seed) => {
        const spots = NAME_BEDS.flatMap(({ line: [...at] }) =>
            at.slice(1).flatMap(([x, z], i) => {
                const [fromX, fromZ] = at[i] ?? [x, z];
                return [0, 0.25, 0.5, 0.75, 1].map(
                    (share) => [fromX + (x - fromX) * share, fromZ + (z - fromZ) * share] as const,
                );
            }),
        );
        const over = plants(RESORT, createRandom(seed)).filter(({ x, z, size }) =>
            spots.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 0.14 + size * 0.66),
        );
        expect(over).toEqual([]);
    });

    it('lie flat on their beds', () => {
        const pieces = createPieces({ windowed: true, rooted: true });
        addNameBeds(pieces);
        const { max } = new Box3().setFromObject(pieces.build(createUniforms()));
        expect(max.y).toBeLessThan(0.09);
    });

    it('lie on the banks, off the low track', () => {
        for (const spot of NAME_BEDS.flatMap(({ line: spots }) => spots)) {
            const low = line.filter(({ y }) => y < 0.3);
            const near = Math.min(...low.map(({ x, z }) => Math.hypot(x - spot[0], z - spot[1])));
            expect(near).toBeGreaterThan(0.2);
        }
    });
});

describe('the trees of Fantasyland', () => {
    it('stand outside its buildings', () => {
        const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
        const inside = FANTASYLAND_TREES.filter(([x, z]) => blocks.some((b) => contains(b, x, z)));
        expect(inside).toEqual([]);
    });
});
