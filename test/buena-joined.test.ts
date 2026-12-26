import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addBuenaVista } from '../page/scene/buena-vista';
import { floating, partsOf } from './parts';

describe('the models of Buena Vista Street', () => {
    it('have no part that hangs in mid-air', () => {
        const parts = partsOf(addBuenaVista);
        expect(parts.length).toBeGreaterThan(1000);
        const spots = floating(parts).map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });
});
