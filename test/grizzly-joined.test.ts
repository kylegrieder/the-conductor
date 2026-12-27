import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAirfieldEntry } from '../page/scene/airfield-entry';
import { addMill } from '../page/scene/eureka-mill';
import type { Pieces } from '../page/scene/pieces';
import { flickering, floating, partsOf } from './parts';

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ["airfield's entrance", addAirfieldEntry],
    ['Eureka mill', addMill],
];

describe('the models of Grizzly Peak', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const spots = floating(partsOf(draw)).map(({ box }) =>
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
