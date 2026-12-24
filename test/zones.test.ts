import { describe, expect, it } from 'vitest';

import { createZones, landColour } from '../page/scene/zones';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';

describe('zones', () => {
    it('has a colour for every land', () => {
        expect(RIDES.filter(({ land }) => !landColour(land))).toEqual([]);
    });

    it('gives a ride the look of its own land', () => {
        const { zoneAt } = createZones(RESORT);
        const [x, z] = RESORT.landmarks.butte;
        expect(zoneAt(x, z)).toBe('frontier');
        expect(zoneAt(RESORT.landmarks.space[0], -27)).toBe('tomorrow');
    });

    it('leaves places far from any ride plain', () => {
        expect(createZones(RESORT).zoneAt(35, -79)).toBe('plain');
    });
});
