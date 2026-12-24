import { describe, expect, it } from 'vitest';

import { press, startsWithIntro } from '../page/controls';
import { freshState } from '../page/store';

const state = freshState(0);

describe('the buttons', () => {
    it('fly to one park at a time, and back out when pressed again', () => {
        const flown = { ...state, ...press(state, 'dl') };
        expect(flown.park).toBe('dl');
        expect(press(flown, 'dca')).toEqual({ park: 'dca' });
        expect(press(flown, 'dl')).toEqual({ park: undefined });
    });

    it('switch the 1928 look and the sound separately', () => {
        const filmed = { ...state, ...press(state, 'film') };
        expect(filmed).toMatchObject({ film: true, sound: false });
        expect({ ...filmed, ...press(filmed, 'sound') }).toMatchObject({ film: true, sound: true });
        expect(press(filmed, 'film')).toEqual({ film: false });
    });

    it('replay the intro over the whole resort, ending in colour', () => {
        const busy = { ...state, park: 'dca', film: true, sound: true } as const;
        expect({ ...busy, ...press(busy, 'intro') }).toMatchObject({
            intro: 'card',
            park: undefined,
            film: false,
            sound: true,
        });
        expect(press({ ...state, intro: 'opening' }, 'skip')).toEqual({ intro: 'none' });
    });
});

describe('startsWithIntro', () => {
    it('plays once per browser, and never with reduced motion', () => {
        expect(startsWithIntro(false, false)).toBe(true);
        expect(startsWithIntro(true, false)).toBe(false);
        expect(startsWithIntro(false, true)).toBe(false);
    });
});
