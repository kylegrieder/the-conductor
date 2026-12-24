import { describe, expect, it } from 'vitest';

import { placeOf } from '../page/scene/landmarks';
import { RESORT } from './map-fixture';

describe('placeOf', () => {
    it('finds a ride by its name', () => {
        const { x, z } = placeOf(RESORT, 'Pixar Pal-A-Round');
        expect(Math.hypot(x + 29.5, z - 44)).toBeLessThan(1);
    });

    it('refuses a ride that is not on the map', () => {
        expect(() => placeOf(RESORT, 'PeopleMover')).toThrow('PeopleMover');
    });
});
