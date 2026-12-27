import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addDowntownDisney } from '../page/scene/downtown-disney';
import { addGrandCalifornian } from '../page/scene/grand-californian';
import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { surroundingTrees } from '../page/scene/surrounding-spots';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf } from './sweep';

const UP = new Vector3(0, 1, 0);

describe('plants round Downtown Disney and the Grand Californian', () => {
    const pieces = createPieces({ windowed: true });
    addDowntownDisney(pieces);
    addGrandCalifornian(pieces);
    const scenery = sceneryOf(pieces.build(createUniforms()));

    it.each([7, 1])('never grow inside or below anything that is built, in planting %i', (seed) => {
        const everything = [...plants(RESORT, createRandom(seed)), ...surroundingTrees(RESORT)];
        const grown = everything.filter(({ x, z }) => x > -65 && x < -13 && z > -9 && z < 24);
        expect(grown.length).toBeGreaterThan(100);
        const covered = grown.filter(({ x, z }) =>
            firstHit(scenery, new Vector3(x, 0.02, z), UP, 2.5),
        );
        expect(covered.map(({ kind, x, z }) => `${kind} ${x.toFixed(2)},${z.toFixed(2)}`)).toEqual(
            [],
        );
    });
});
