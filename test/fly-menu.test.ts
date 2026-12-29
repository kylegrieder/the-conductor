import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { attractionsIn, DOWNTOWN_PLACES, flyToPlace, flyToRide } from '../page/fly-menu';
import { subjectOf } from '../page/ride-panel';
import { areaView } from '../page/scene/areas';
import { freshState } from '../page/store';

const state = freshState(0);

describe('the Fly to lists', () => {
    it('hold every attraction once, under its own park', () => {
        for (const park of ['dl', 'dca'] as const) {
            const listed = attractionsIn(park).flatMap(({ rides }) => rides);
            const real = RIDES.filter((ride) => ride.park === park);
            expect(new Set(listed)).toEqual(new Set(real));
            expect(listed).toHaveLength(real.length);
        }
    });

    it('group attractions by land, in alphabetical order', () => {
        for (const { land, rides } of attractionsIn('dl')) {
            expect(new Set(rides.map((ride) => ride.land))).toEqual(new Set([land]));
            const names = rides.map(({ name }) => name);
            expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b)));
        }
    });

    it('fly to an attraction and show its details, even if it was chosen before', () => {
        const once = { ...state, ...flyToRide({ ...state, menu: 'main', park: 'dl' }, 'a') };
        expect(once).toMatchObject({ ride: 'a', panel: 'ride', park: undefined, menu: undefined });
        const again = { ...once, ...flyToRide(once, 'a') };
        expect(again).toMatchObject({ ride: 'a', panel: 'ride', flights: once.flights + 1 });
    });
});

describe('the Downtown Disney list', () => {
    const [shops, hotels] = DOWNTOWN_PLACES;
    const names = (land: typeof shops) => land?.rides.map(({ name }) => name);

    it('holds the pavilion and the big store, then the three hotels', () => {
        expect(names(shops)).toEqual(['Lawn Pavilion & LIVE! Stage', 'World of Disney']);
        expect(names(hotels)).toEqual([
            'Disneyland Hotel',
            'Grand Californian Hotel',
            'Pixar Place Hotel',
        ]);
    });

    it('has a close view of every entry', () => {
        for (const { id } of DOWNTOWN_PLACES.flatMap(({ rides }) => rides))
            expect(areaView(id)?.distance, id).toBeLessThan(40);
    });

    it('flies to a hotel and opens its card, even if it was chosen before', () => {
        const once = { ...state, ...flyToPlace({ ...state, menu: 'main' }, 'Pixar Place Hotel') };
        expect(once).toMatchObject({ area: 'Pixar Place Hotel', menu: undefined, flights: 1 });
        const again = { ...once, ...flyToPlace(once, 'Pixar Place Hotel') };
        expect(again).toMatchObject({ panel: 'ride', flights: 2 });
        expect(subjectOf(again)?.title).toBe('Pixar Place Hotel');
    });

    it('closes a card that is about somewhere else', () => {
        const open = { ...state, ...flyToPlace(state, 'Disneyland Hotel') };
        const left = { ...open, ...flyToPlace(open, 'World of Disney') };
        expect(left).toMatchObject({ area: 'World of Disney', panel: undefined, flights: 2 });
    });

    it('leaves Mickey’s panel open on the way to a place with no card', () => {
        const asked = { ...state, panel: 'ask' } as const;
        expect({ ...asked, ...flyToPlace(asked, 'World of Disney') }.panel).toBe('ask');
    });
});
