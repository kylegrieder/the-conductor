import { type Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addBlackSpireOutpost } from '../page/scene/black-spire-outpost';
import { addBlackSpireRocks } from '../page/scene/black-spire-rocks';
import { addFalconBerth } from '../page/scene/falcon-berth';
import { HEIGHT_SCALE } from '../page/scene/building-mesh';
import { contains, edgeDistance, ring } from '../page/scene/outline';
import type { Pieces } from '../page/scene/pieces';
import { addResistanceForest } from '../page/scene/resistance-forest';
import { awing, echelon, falcon, xwing } from '../page/scene/starships';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';

// The map draws the plain buildings, whose vents, parapets and banners are among these models.
const onMappedRoof = ({ min, max }: Box3): boolean => {
    const [x, z] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
    return RESORT.buildings.some(
        ({ outline, height }) =>
            min.y < height * HEIGHT_SCALE + 0.5 &&
            (contains(ring(outline), x, z) || edgeDistance(ring(outline), x, z) < 0.12),
    );
};

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    [
        'village, ship berth and rocks',
        (pieces) => {
            addBlackSpireOutpost(pieces, RESORT);
            addFalconBerth(pieces);
            addBlackSpireRocks(pieces);
        },
    ],
    ['forest', addResistanceForest],
    ['Millennium Falcon', (pieces) => falcon(pieces.group(0, 0))],
    ['blue fighter', (pieces) => xwing(pieces.group(0, 0))],
    ['red fighter', (pieces) => awing(pieces.group(0, 0))],
    ['shuttle', (pieces) => echelon(pieces.group(0, 0))],
];

describe("the models of Galaxy's Edge", () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        expect(parts.length).toBeGreaterThan(10);
        const loose = floating(parts).filter(({ box }) => !onMappedRoof(box));
        const spots = loose.map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        expect(flickering(partsOf(draw), 0.02)).toEqual([]);
    });
});
