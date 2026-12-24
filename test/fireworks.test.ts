import { describe, expect, it } from 'vitest';

import { createFireworks } from '../page/scene/fireworks';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const make = () => createFireworks(RESORT, createUniforms(), createRandom(3));
const pass = (fireworks: ReturnType<typeof make>, seconds: number, showing: boolean) => {
    for (let i = 0; i < seconds * 20; i++) fireworks.move(0.05, showing);
};

describe('the fireworks', () => {
    it('costs nothing to draw until something goes off', () => {
        const fireworks = make();
        pass(fireworks, 5, false);
        expect(fireworks.object.visible).toBe(false);
    });

    it('keeps going through a show and fades after it', () => {
        const fireworks = make();
        pass(fireworks, 20, true);
        expect(fireworks.object.visible).toBe(true);
        pass(fireworks, 4, false);
        expect(fireworks.object.visible).toBe(false);
    });

    it('finishes a volley even when the timeline has moved past the show', () => {
        const fireworks = make();
        fireworks.launch(8);
        pass(fireworks, 2, false);
        expect(fireworks.object.visible).toBe(true);
    });
});
