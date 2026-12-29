import { describe, expect, it, vi } from 'vitest';

import map from '../page/map/resort.json';
import type { ResortMap } from '../page/map/types';
import { createBursts } from '../page/scene/firework-bursts';
import { createFireworks } from '../page/scene/fireworks';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the fireworks', () => {
    const start = () => {
        const load = vi.fn(async () => createBursts);
        const resort = map as unknown as ResortMap;
        return { load, show: createFireworks(resort, createUniforms(), createRandom(1), load) };
    };

    it('are not fetched on a night without any', () => {
        const { load, show } = start();
        show.move(0.1, false);
        expect(load).not.toHaveBeenCalled();
    });

    it('still go off when launched before they have arrived', async () => {
        const { show } = start();
        show.launch(3);
        show.move(0.1, false);
        await settle();
        show.move(0.1, false);
        expect(show.object.children[0]?.visible).toBe(true);
    });
});
