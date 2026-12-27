import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addSanFransokyo } from '../page/scene/san-fransokyo';
import { flickering, floating, mappedParts, partsOf } from './parts';

const models = partsOf(addSanFransokyo);
const mapped = mappedParts([-13, -3.3], [32, 40]);
// A canopy's trim touches its block on the map, under the canopy's own roof.
const onTheMap = flickering(mapped, 0.02);

describe('the models of San Fransokyo Square', () => {
    it('have no part that hangs in mid-air', () => {
        const loose = floating([...models, ...mapped]).filter((part) => models.includes(part));
        const spots = loose.map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it('share no plane in two colours with each other or the buildings', () => {
        const pairs = flickering([...models, ...mapped], 0.02);
        expect(pairs.filter((pair) => !onTheMap.includes(pair))).toEqual([]);
    });
});
