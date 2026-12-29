import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    DEFAULT_VOLUME,
    earshot,
    loudnessOf,
    rememberedVolumes,
    rememberVolume,
} from '../page/volume';

const KEY = 'conductor:volumes';
let kept: Map<string, string>;

beforeEach(() => {
    kept = new Map();
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => kept.set(key, value),
    });
});
afterEach(() => vi.unstubAllGlobals());

const usual = { music: DEFAULT_VOLUME, noise: DEFAULT_VOLUME };

describe('how much is heard from afar', () => {
    it('is all of it over the parks, some of it over the resort, and nothing from the farthest', () => {
        expect(earshot(20)).toBe(1);
        expect(earshot(98)).toBe(1);
        expect(earshot(158)).toBeGreaterThan(0.3);
        expect(earshot(158)).toBeLessThan(0.8);
        expect(earshot(240)).toBe(0);
    });
});

describe('the volumes', () => {
    it('are remembered one by one', () => {
        expect(rememberedVolumes()).toEqual(usual);
        rememberVolume('noise', 0);
        rememberVolume('music', 0.8);
        expect(rememberedVolumes()).toEqual({ music: 0.8, noise: 0 });
    });

    it.each(['', 'null', '3', '{"music":"loud","noise":7}', '{"music":-1}'])(
        'are the usual ones where %s was stored',
        (text) => {
            kept.set(KEY, text);
            expect(rememberedVolumes()).toEqual(usual);
        },
    );

    it('still work where the browser blocks storage', () => {
        const refuse = () => {
            throw new Error('Blocked');
        };
        vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse });
        expect(() => rememberVolume('music', 0.2)).not.toThrow();
        expect(rememberedVolumes()).toEqual(usual);
    });

    it('start at the middle of the slider', () => {
        expect(DEFAULT_VOLUME).toBe(0.5);
    });

    it('go from silence to full, and halfway sounds like half', () => {
        expect(loudnessOf(0)).toBe(0);
        expect(loudnessOf(1)).toBe(1);
        expect(loudnessOf(0.5)).toBe(0.25);
    });
});
