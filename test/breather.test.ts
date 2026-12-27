import { describe, expect, it } from 'vitest';

import { createBreather } from '../page/scene/breather';

function setup() {
    let clock = 0;
    let pauses = 0;
    const breathe = createBreather(
        () => clock,
        async () => void pauses++,
    );
    return { breathe, spend: (ms: number) => (clock += ms), pauses: () => pauses };
}

describe('the breather', () => {
    it('gives the page a turn once a stretch of work has been long', async () => {
        const { breathe, spend, pauses } = setup();
        spend(100);
        await breathe();
        expect(pauses()).toBe(1);
    });

    it('carries on after short work, and adds the short stretches up', async () => {
        const { breathe, spend, pauses } = setup();
        spend(15);
        await breathe();
        expect(pauses()).toBe(0);
        spend(15);
        await breathe();
        expect(pauses()).toBe(1);
    });
});
