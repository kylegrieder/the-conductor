import { afterEach, describe, expect, it, vi } from 'vitest';

import { rememberChoice } from '../page/remembered-settings';
import { startsWithMusic, startsWithNoise } from '../page/sound-start';

describe('what a visitor hears to begin with', () => {
    const kept = new Map<string, string>();
    const remember = () =>
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => kept.get(key) ?? null,
            setItem: (key: string, value: string) => kept.set(key, value),
        });
    afterEach(() => {
        kept.clear();
        vi.unstubAllGlobals();
    });

    it('is the music and the noise, until they turn one off', () => {
        remember();
        expect([startsWithMusic(), startsWithNoise()]).toEqual([true, true]);
        rememberChoice('music', { music: false });
        expect([startsWithMusic(), startsWithNoise()]).toEqual([false, true]);
    });

    it('is both where the browser keeps nothing', () => {
        vi.stubGlobal('localStorage', undefined);
        expect([startsWithMusic(), startsWithNoise()]).toEqual([true, true]);
    });
});
