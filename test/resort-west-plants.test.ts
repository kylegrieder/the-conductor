import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addDowntownDisney } from '../page/scene/downtown-disney';
import { addGrandCalifornian } from '../page/scene/grand-californian';
import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { coveredGround } from '../page/scene/land-footprints';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { surroundingTrees } from '../page/scene/surrounding-spots';
import { RESORT } from './map-fixture';
import { firstHit, insideAny, sceneryOf } from './sweep';

const UP = new Vector3(0, 1, 0);
const [STEP, PLANT] = [0.12, 0.12];
const BESIDE = [
    [0, 0],
    [PLANT, 0],
    [-PLANT, 0],
    [0, PLANT],
    [0, -PLANT],
] as const;
const steps = (from: number, to: number) =>
    Array.from({ length: Math.floor((to - from) / STEP) }, (_, i) => from + i * STEP);

describe('plants round Downtown Disney and the Grand Californian', () => {
    const pieces = createPieces({ windowed: true });
    addDowntownDisney(pieces);
    addGrandCalifornian(pieces);
    const scenery = sceneryOf(pieces.build(createUniforms()));

    // Holds for every planting, of which the test below draws only a few
    it('are kept off all ground below anything that is built, and a little beyond it', () => {
        const kept = insideAny(coveredGround(RESORT));
        const below = steps(-65, -13).flatMap((x) =>
            steps(-9, 26).flatMap((z) =>
                firstHit(scenery, new Vector3(x, 0.02, z), UP, 2.5) ? [[x, z] as const] : [],
            ),
        );
        expect(below.length).toBeGreaterThan(20_000);
        const open = below.filter(([x, z]) => BESIDE.some(([a, b]) => !kept(x + a, z + b)));
        expect(open.map(([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`)).toEqual([]);
    });

    it.each([7, 1, 2, 10, 12])(
        'never grow inside or below anything that is built, in planting %i',
        (seed) => {
            const everything = [...plants(RESORT, createRandom(seed)), ...surroundingTrees(RESORT)];
            const grown = everything.filter(({ x, z }) => x > -65 && x < -13 && z > -9 && z < 24);
            expect(grown.length).toBeGreaterThan(100);
            const covered = grown.filter(({ x, z }) =>
                firstHit(scenery, new Vector3(x, 0.02, z), UP, 2.5),
            );
            expect(
                covered.map(({ kind, x, z }) => `${kind} ${x.toFixed(2)},${z.toFixed(2)}`),
            ).toEqual([]);
        },
    );
});
