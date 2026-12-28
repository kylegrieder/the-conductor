import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAirfieldEntry } from '../page/scene/airfield-entry';
import { addMill } from '../page/scene/eureka-mill';
import type { Pieces } from '../page/scene/pieces';
import { flickering, floating, mappedParts, partsOf } from './parts';

const mapped = mappedParts([-19, -4], [5, 28]);
// Neighbours on the map share walls that no camera sees.
const onTheMap = flickering(mapped, 0.02);

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ["airfield's entrance", addAirfieldEntry],
    ['Eureka mill', addMill],
];

describe('the models of Grizzly Peak', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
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
