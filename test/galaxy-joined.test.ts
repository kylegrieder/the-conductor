import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addBlackSpireOutpost } from '../page/scene/black-spire-outpost';
import { addBlackSpireRocks } from '../page/scene/black-spire-rocks';
import { addFalconBerth } from '../page/scene/falcon-berth';
import type { Pieces } from '../page/scene/pieces';
import { addResistanceForest } from '../page/scene/resistance-forest';
import { addSpireYard } from '../page/scene/spire-yard';
import { echelon } from '../page/scene/first-order-shuttle';
import { awing, falcon, orangexwing, xwing } from '../page/scene/starships';
import { RESORT } from './map-fixture';
import { flickering, floating, mappedParts, partsOf } from './parts';

// The map draws the plain buildings that vents, parapets and banners are fixed to.
const mapped = mappedParts([-42, -9.5], [-70, -48]);

// Neighbours on the map share walls that no camera sees.
const onTheMap = flickering(mapped, 0.02);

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
    ['containers and roofs backstage', addSpireYard],
    ['Millennium Falcon', (pieces) => falcon(pieces.group(0, 0))],
    ['blue fighter', (pieces) => xwing(pieces.group(0, 0))],
    ['orange fighter', (pieces) => orangexwing(pieces.group(0, 0))],
    ['red fighter', (pieces) => awing(pieces.group(0, 0))],
    ['shuttle', (pieces) => echelon(pieces.group(0, 0))],
];

describe("the models of Galaxy's Edge", () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        expect(parts.length).toBeGreaterThan(10);
        const loose = floating([...parts, ...mapped]).filter((part) => parts.includes(part));
        const spots = loose.map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        const pairs = flickering([...partsOf(draw), ...mapped], 0.02);
        expect(pairs.filter((pair) => !onTheMap.includes(pair))).toEqual([]);
    });
});
