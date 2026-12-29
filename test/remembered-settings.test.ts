import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { press } from '../page/controls';
import { rememberChoice, rememberedSettings, restoredState } from '../page/remembered-settings';
import { freshState, PHONE_START, seesMickey } from '../page/store';

const KEY = 'conductor:settings';
const OLD_SAVER = 'conductor:battery-saver';

let kept: Map<string, string>;
const choose = (button: Parameters<typeof press>[1], state = freshState(0)) =>
    rememberChoice(button, press(state, button));

beforeEach(() => {
    kept = new Map();
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => kept.set(key, value),
        removeItem: (key: string) => kept.delete(key),
    });
});
afterEach(() => vi.unstubAllGlobals());

describe('the choices a browser remembers', () => {
    it('keep the music on for whoever left the old sound button on', () => {
        localStorage.setItem('conductor:settings', JSON.stringify({ sound: true, film: true }));
        expect(rememberedSettings()).toEqual({ music: true, film: true });
        localStorage.setItem('conductor:settings', JSON.stringify({ sound: true, music: false }));
        expect(rememberedSettings()).toEqual({ music: false });
    });

    it.each([
        'towers',
        'labels',
        'clips',
        'mickey',
        'film',
        'music',
        'noise',
        'saver',
        'slim',
    ] as const)('include %s, as it was pressed', (name) => {
        choose(name);
        expect(rememberedSettings()).toEqual({ [name]: !freshState(0)[name] });
    });

    it('are kept together in one value', () => {
        choose('towers');
        choose('music');
        expect(rememberedSettings()).toEqual({ towers: false, music: true });
        expect([...kept.keys()]).toEqual([KEY]);
    });

    it('leave out hiding everything, the menus and the places flown to', () => {
        for (const button of ['bare', 'menu', 'filters', 'dl', 'ask', 'details', 'intro'] as const)
            choose(button);
        expect(kept.size).toBe(0);
    });

    it.each(['not json', 'null', '7', '"towers"', '[false]'])(
        'are none when it holds %s',
        (text) => {
            kept.set(KEY, text);
            expect(rememberedSettings()).toEqual({});
        },
    );

    it('take only the known names, and only yes or no', () => {
        kept.set(KEY, '{"towers":"no","labels":false,"bare":true,"saver":1}');
        expect(rememberedSettings()).toEqual({ labels: false });
    });

    it('take in the battery saver as it was kept before, once', () => {
        kept.set(OLD_SAVER, 'yes');
        expect(rememberedSettings()).toEqual({ saver: true });
        expect(kept.has(OLD_SAVER)).toBe(false);
        choose('saver', { ...freshState(0), saver: true });
        expect(rememberedSettings()).toEqual({ saver: false });
    });

    it('are simply forgotten where the browser blocks storage', () => {
        const refuse = () => {
            throw new Error('Storage is blocked');
        };
        vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
        expect(() => choose('towers')).not.toThrow();
        expect(restoredState(false)).toEqual({});
    });
});

describe('a visit that remembers', () => {
    it('lets a choice about Mickey win over how a phone starts', () => {
        choose('mickey', { ...freshState(0), ...PHONE_START });
        const state = { ...freshState(0), ...PHONE_START, ...restoredState(false) };
        expect(seesMickey(state)).toBe(true);
    });

    it('keeps him away for good once he has been hidden, on any screen', () => {
        choose('mickey');
        const state = { ...freshState(0), ...PHONE_START, ...restoredState(false) };
        expect(seesMickey({ ...state, panel: 'ask' })).toBe(false);
    });

    it('lets the timeline stay open on a phone', () => {
        choose('slim', { ...freshState(0), ...PHONE_START });
        expect({ ...PHONE_START, ...restoredState(false) }.slim).toBe(false);
    });

    it('leaves the look of the film to a shared link', () => {
        choose('film');
        choose('towers');
        expect(restoredState(true)).toEqual({ towers: false });
        expect(restoredState(false)).toEqual({ towers: false, film: true });
    });
});
