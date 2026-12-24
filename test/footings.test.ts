import { describe, expect, it } from 'vitest';

import { createBuildings } from '../page/scene/buildings';
import { footings } from '../page/scene/footings';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';

describe('footings', () => {
    const uniforms = createUniforms();
    const heights = footings(RESORT, [
        createBuildings(RESORT, uniforms, createRandom(7)),
        createLandmarks(RESORT, uniforms).solid,
    ]);
    const under = (name: string) => heights.get(RIDES.find((r) => r.name === name)?.id ?? '');

    it('stands a column on top of the mountain or tower it would be hidden in', () => {
        expect(under('Matterhorn Bobsleds')).toBeGreaterThan(4);
        expect(under('Guardians of the Galaxy')).toBeGreaterThan(5);
    });

    it('stands the treehouse column on top of its tree', () => {
        expect(under('Adventureland Treehouse')).toBeGreaterThan(1.5);
    });

    it('stands a column on the ground in the open air', () => {
        expect(under('Casey Jr. Circus Train')).toBe(0);
    });

    it('stands Dumbo’s column on top of the ride’s balloon', () => {
        expect(under('Dumbo the Flying Elephant')).toBeGreaterThan(1);
    });

    it('knows the footing of every ride', () => {
        expect(heights.size).toBe(RESORT.rides.length);
    });
});
