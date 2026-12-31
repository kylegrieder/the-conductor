import { describe, expect, it, vi } from 'vitest';

import {
    chooseArea,
    chooseRide,
    keepsMenu,
    press,
    startsWithIntro,
    type Button,
} from '../page/controls';
import { freshState, PHONE_START, seesMickey, type AppState } from '../page/store';

const state = freshState(0);

describe('the buttons', () => {
    it('fly to one park at a time, and back out when pressed again', () => {
        const flown = { ...state, ...press(state, 'dl') };
        expect(flown.park).toBe('dl');
        expect(press(flown, 'dca')).toMatchObject({ park: 'dca' });
        expect(press(flown, 'dl')).toMatchObject({ park: undefined });
    });

    it('switch the 1928 look, the music and the park noise separately', () => {
        const filmed = { ...state, ...press(state, 'film') };
        expect(filmed).toMatchObject({ film: true, music: false, noise: false });
        const playing = { ...filmed, ...press(filmed, 'music') };
        expect(playing).toMatchObject({ film: true, music: true, noise: false });
        expect({ ...playing, ...press(playing, 'noise') }).toMatchObject({
            music: true,
            noise: true,
        });
        expect(press(filmed, 'film')).toEqual({ film: false });
    });

    it('hide the wait towers and bring them back, without folding the menu', () => {
        expect(state.towers).toBe(true);
        const hidden = { ...state, ...press(state, 'towers') };
        expect(hidden).toEqual({ ...state, towers: false });
        expect(press(hidden, 'towers')).toEqual({ towers: true });
        expect(press(hidden, 'intro')).toMatchObject({ towers: true });
        expect(keepsMenu('towers')).toBe(true);
    });

    it('switch the battery saver without folding the menu, and leave it on for the intro', () => {
        const saving = { ...state, ...press(state, 'saver') };
        expect(saving).toEqual({ ...state, saver: true });
        expect(press(saving, 'saver')).toEqual({ saver: false });
        expect({ ...saving, ...press(saving, 'intro') }).toMatchObject({ saver: true });
        expect(keepsMenu('saver')).toBe(true);
    });

    it('hide the video windows and bring them back, without folding the menu', () => {
        expect(press(state, 'clips')).toEqual({ clips: false });
        expect(press({ ...state, clips: false }, 'clips')).toEqual({ clips: true });
        expect(keepsMenu('clips')).toBe(true);
    });

    it('hide Mickey and bring him back, taking his speech bubble with him', () => {
        const talking = { ...state, facts: 2, telling: true };
        const hidden = { ...talking, ...press(talking, 'mickey') };
        expect(hidden).toMatchObject({ mickey: false, telling: false });
        expect(press(hidden, 'mickey')).toMatchObject({ mickey: true, telling: false });
        expect(press(hidden, 'intro')).toMatchObject({ mickey: true });
        expect(keepsMenu('mickey')).toBe(true);
    });

    it('ask Mickey for one fact after another', () => {
        const once = { ...state, ...press(state, 'fact') };
        expect(once).toMatchObject({ telling: true, facts: 1 });
        expect(press(once, 'fact')).toMatchObject({ telling: true, facts: 2 });
        expect(press(once, 'hush')).toEqual({ telling: false });
    });

    it('close his bubble when a panel opens, because both need the room', () => {
        const talking = { ...state, telling: true };
        for (const button of ['ask', 'hood', 'credits', 'intro'] as const)
            expect(press(talking, button)).toMatchObject({ telling: false });
        expect(chooseRide(talking, 'matterhorn')).toMatchObject({ telling: false });
    });

    it('replay the intro over the whole resort, ending in colour', () => {
        const busy = { ...state, park: 'dca', film: true, music: true } as const;
        expect({ ...busy, ...press(busy, 'intro') }).toMatchObject({
            intro: 'card',
            park: undefined,
            film: false,
            music: true,
        });
        expect(press({ ...state, intro: 'opening' }, 'skip')).toEqual({ intro: 'none' });
    });

    it('open the park from the card with a flight, or without one when motion is reduced', () => {
        const reading = { ...state, intro: 'card' } as const;
        expect(press(reading, 'open')).toEqual({ intro: 'opening' });
        expect(press(reading, 'open', true)).toEqual({ intro: 'none' });
    });
});

describe('the Downtown Disney button', () => {
    it('flies there, and back out when pressed again', () => {
        const from = { ...state, park: 'dl', panel: 'ride', ride: 'a' } as const;
        const there = { ...from, ...press(from, 'downtown') };
        expect(there).toMatchObject({ area: 'Downtown Disney', park: undefined, ride: undefined });
        expect(there.panel).toBeUndefined();
        expect(press(there, 'downtown')).toMatchObject({ area: undefined, park: undefined });
    });

    it('lets go of the place when a park is chosen', () => {
        const there = { ...state, ...press(state, 'downtown') };
        expect(press(there, 'dca')).toMatchObject({ park: 'dca', area: undefined });
    });
});

describe('the Ask Mickey button', () => {
    const asked = { ...state, panel: 'ask', ride: 'a', route: ['a', 'b'] } as const;

    it('opens the panel, and closes it when pressed again, taking the route with it', () => {
        expect(press(state, 'ask')).toEqual({ panel: 'ask', telling: false });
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

describe('the Site engineering specs button', () => {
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

describe('the filters', () => {
    it('open in place of the menu, and close again', () => {
        expect(press({ ...state, menu: 'main' }, 'filters')).toEqual({ menu: 'filters' });
        expect(press({ ...state, menu: 'filters' }, 'filters')).toEqual({ menu: undefined });
    });

    it('hide the names of the rides without touching their wait towers', () => {
        expect(press(state, 'labels')).toEqual({ labels: false });
        expect(press(state, 'towers')).toEqual({ towers: false });
        expect(keepsMenu('labels')).toBe(true);
    });

    it('hide everything but the park, closing whatever is open', () => {
        const busy = {
            ...state,
            intro: 'opening',
            panel: 'ride',
            ride: 'x',
            telling: true,
            menu: 'filters',
        } as const;
        const bare = { ...busy, ...press(busy, 'bare') };
        expect(bare).toMatchObject({ bare: true, panel: undefined, telling: false });
        // Forgetting the ride would fly the camera away from the view being kept
        expect(bare).toMatchObject({ ride: 'x', intro: 'none' });
        // What was filtered before is still filtered when it all comes back
        expect(bare).toMatchObject({ towers: true, labels: true, clips: true, mickey: true });
        expect(press(bare, 'bare')).toMatchObject({ bare: false });
        expect(keepsMenu('bare')).toBe(false);
    });
});

describe('the menu', () => {
    it('makes way for a ride or a place chosen on the map', () => {
        const open = { ...state, menu: 'filters' as const };
        expect(chooseRide(open, 'a')).toMatchObject({ menu: undefined });
        const area = { name: 'Pixar Place Hotel', park: undefined, hasCard: true } as const;
        expect(chooseArea(open, area)).toMatchObject({ menu: undefined });
    });

    it('opens, and closes when pressed again', () => {
        expect(press(state, 'menu')).toEqual({ menu: 'main' });
        expect(press({ ...state, menu: 'main' }, 'menu')).toEqual({ menu: undefined });
    });

    it('gives way to the replays of the timeline, which fold away again', () => {
        const open = { ...state, ...press({ ...state, menu: 'main' }, 'replay') };
        expect(open).toMatchObject({ menu: 'replay' });
        expect(press(open, 'replay')).toEqual({ menu: undefined });
        expect(keepsMenu('replay')).toBe(false);
    });

    it('stays open only for the switches a visitor may want to press together', () => {
        expect((['film', 'music', 'noise'] as const).every(keepsMenu)).toBe(true);
        expect((['dl', 'dca', 'intro', 'ask', 'hood', 'credits'] as const).some(keepsMenu)).toBe(
            false,
        );
    });

    it('opens the credits in place of another panel, and closes them again', () => {
        const asked = { ...state, panel: 'ask', route: ['a', 'b'] } as const;
        const open = { ...asked, ...press(asked, 'credits') };
        expect(open).toMatchObject({ panel: 'credits', route: [] });
        expect(press(open, 'credits')).toMatchObject({ panel: undefined });
    });
});

describe('startsWithIntro', () => {
    it('greets each browser once', () => {
        expect(startsWithIntro(false, () => false)).toBe(true);
        expect(startsWithIntro(false, () => true)).toBe(false);
    });

    it('waits for another visit after a shared link, which must not count as seeing it', () => {
        const seenBefore = vi.fn(() => false);
        expect(startsWithIntro(true, seenBefore)).toBe(false);
        expect(seenBefore).not.toHaveBeenCalled();
    });
});

describe('choosing a ride', () => {
    const chosen = { ...state, park: 'dl', ...chooseRide(state, 'matterhorn') } as const;

    it('opens its details and flies there', () => {
        expect(chosen).toMatchObject({ panel: 'ride', ride: 'matterhorn', park: undefined });
        expect(chosen.flights).toBe(state.flights + 1);
    });

    it('closes the details when the same ride is chosen again, without moving the camera', () => {
        const closed = { ...chosen, ...chooseRide(chosen, 'matterhorn') };
        expect(closed).toMatchObject({ panel: undefined, ride: 'matterhorn' });
        expect(closed.flights).toBe(chosen.flights);
    });

    it('swaps straight to another ride', () => {
        expect(chooseRide(chosen, 'dumbo')).toMatchObject({ panel: 'ride', ride: 'dumbo' });
    });

    it('drops the route Claude drew', () => {
        const asked = { ...state, panel: 'ask', route: ['a', 'b'] } as const;
        expect(chooseRide(asked, 'dumbo').route).toEqual([]);
    });

    it('closes the details when a park button flies away', () => {
        expect(press(chosen, 'dl')).toMatchObject({ panel: undefined, ride: undefined });
        expect(press({ ...chosen, panel: 'ask' }, 'dl')).not.toHaveProperty('panel');
    });
});

describe('a phone', () => {
    const phone = { ...freshState(0), ...PHONE_START };
    const after = (state: AppState, button: Button) => ({ ...state, ...press(state, button) });

    it('starts with the map clear, and the timeline as one line', () => {
        expect(phone).toMatchObject({ details: false, greeted: true, slim: true });
        expect(seesMickey(phone)).toBe(false);
    });

    it('brings Mickey out for as long as he is being asked something', () => {
        const asking = after(phone, 'ask');
        expect(seesMickey(asking)).toBe(true);
        const talking = after(asking, 'fact');
        expect(seesMickey(after(talking, 'ask'))).toBe(false);
        expect(after(talking, 'ask').telling).toBe(false);
    });

    it('leaves Mickey to the visitor once they have shown or hidden him', () => {
        const shown = after(phone, 'mickey');
        expect(seesMickey(shown)).toBe(true);
        expect(seesMickey(after(after(shown, 'mickey'), 'ask'))).toBe(false);
    });

    it('stays clear after the intro is replayed', () => {
        expect(seesMickey(after(phone, 'intro'))).toBe(false);
    });

    it('unfolds the timeline and folds it again', () => {
        const full = after(phone, 'slim');
        expect(full.slim).toBe(false);
        expect(after(full, 'slim').slim).toBe(true);
    });
});
