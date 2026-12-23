import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';

describe('RIDES', () => {
    it('lists 56 rides with unique ids', () => {
        expect(RIDES).toHaveLength(56);
        expect(new Set(RIDES.map((ride) => ride.id)).size).toBe(56);
    });

    it('covers both parks', () => {
        expect(new Set(RIDES.map((ride) => ride.park))).toEqual(new Set(['dl', 'dca']));
    });
});
