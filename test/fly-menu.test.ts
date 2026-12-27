import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { attractionsIn, flyToRide } from '../page/fly-menu';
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
