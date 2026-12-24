import { describe, expect, it } from 'vitest';

import { press, startsWithIntro } from '../page/controls';
import { freshState } from '../page/store';

const state = freshState(0);

describe('the buttons', () => {
    it('fly to one park at a time, and back out when pressed again', () => {
        const flown = { ...state, ...press(state, 'dl') };
        expect(flown.park).toBe('dl');
        expect(press(flown, 'dca')).toMatchObject({ park: 'dca' });
        expect(press(flown, 'dl')).toMatchObject({ park: undefined });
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

describe('the Ask Claude button', () => {
    const asked = { ...state, panel: 'ask', ride: 'a', route: ['a', 'b'] } as const;

    it('opens the panel, and closes it when pressed again, taking the route with it', () => {
        expect(press(state, 'ask')).toEqual({ panel: 'ask' });
        expect({ ...asked, ...press(asked, 'ask') }).toMatchObject({
            panel: undefined,
            route: [],
            ride: 'a',
        });
    });

    it('lets go of the ride and route when a park is chosen or the intro replayed', () => {
        for (const button of ['dl', 'dca', 'intro'] as const) {
            const after = { ...asked, ...press(asked, button) };
            expect(after).toMatchObject({ ride: undefined, route: [] });
        }
    });
});

describe('the Under the hood button', () => {
    it('shows the whole resort, letting go of any park, ride or route', () => {
        const flown = { ...state, park: 'dl', ride: 'a', route: ['a', 'b'], panel: 'ask' } as const;
        const open = { ...flown, ...press(flown, 'hood') };
        expect(open).toMatchObject({ panel: 'hood', park: undefined, ride: undefined, route: [] });
        expect(press({ ...open, intro: 'opening' }, 'hood')).toEqual({ panel: undefined });
        expect(press({ ...flown, intro: 'opening' }, 'hood')).toMatchObject({ intro: 'none' });
        expect(press(open, 'intro')).toMatchObject({ intro: 'card', panel: undefined });
        expect(press(open, 'hood')).toMatchObject({ panel: undefined });
        expect(press(open, 'ask')).toMatchObject({ panel: 'ask' });
    });
});

describe('startsWithIntro', () => {
    it('plays once per browser, and never with reduced motion', () => {
        expect(startsWithIntro(false, false)).toBe(true);
        expect(startsWithIntro(true, false)).toBe(false);
        expect(startsWithIntro(false, true)).toBe(false);
    });
});
