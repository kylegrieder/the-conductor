import { describe, expect, it } from 'vitest';

import { chooseArea } from '../page/controls';
import { AREAS, areaView, isBeyond, tierAt, ZOOMS } from '../page/scene/areas';
import { rideView, viewOf, WHOLE_RESORT } from '../page/scene/camera';
import { freshState } from '../page/store';
import { decodeSettings, encodeSettings } from '../page/dev/settings';
import { RESORT } from './map-fixture';

const named = (name: string) => {
    const area = AREAS.find((each) => each.name === name);
    if (!area) throw new Error(`${name} is not on the map`);
    return area;
};

describe('the names on the map', () => {
    it('go from the parks to the lands to the rides as the camera comes closer', () => {
        const tiers = [160, 80, 25].map((distance) => tierAt(distance, 'lands', ZOOMS));
        expect(tiers).toEqual(['parks', 'lands', 'rides']);
    });

    it('do not flicker while the camera rests where they change', () => {
        for (const [limit, near, far] of [
            [ZOOMS.lands, 'rides', 'lands'],
            [ZOOMS.parks, 'lands', 'parks'],
        ] as const) {
            expect(tierAt(limit, near, ZOOMS)).toBe(near);
            expect(tierAt(limit, far, ZOOMS)).toBe(far);
        }
    });

    it('are only the two parks and Downtown Disney over the whole resort', () => {
        expect(tierAt(WHOLE_RESORT.distance, 'rides', ZOOMS)).toBe('parks');
        const names = AREAS.filter(({ tiers }) => tiers.includes('parks')).map(({ name }) => name);
        expect(names).toEqual([
            'Disneyland Park',
            'Disney California Adventure',
            'Downtown Disney',
        ]);
    });

    it('take the visitor close enough to see the names of the rides', () => {
        for (const area of AREAS) {
            const view = area.park ? viewOf(area.park) : areaView(area.name);
            expect(tierAt(view?.distance ?? Infinity, 'lands', ZOOMS), area.name).toBe('rides');
        }
    });
});

describe('the windows onto videos', () => {
    it('show beside a ride but not over the whole resort', () => {
        const ride = RESORT.rides[0];
        const view = ride && rideView(RESORT, ride.id);
        expect(isBeyond(view?.distance ?? Infinity, ZOOMS.clips, true)).toBe(false);
        expect(isBeyond(WHOLE_RESORT.distance, ZOOMS.clips, false)).toBe(true);
        expect(isBeyond(80, ZOOMS.clips, false)).toBe(true);
    });
});

describe('pressing a name', () => {
    const state = { ...freshState(0), ride: 'x', panel: 'ride', park: 'dca' } as const;

    it('leaves the ride for that land', () => {
        expect(chooseArea(state, named('Cars Land'))).toMatchObject({
            area: 'Cars Land',
            ride: undefined,
            park: undefined,
            panel: undefined,
            flights: 1,
        });
    });

    it('goes to the gates of a park, even from a park', () => {
        const change = chooseArea(state, named('Disneyland Park'));
        expect(change).toMatchObject({ park: 'dl', area: undefined, flights: 1 });
    });
});

describe('the distances in a preview link', () => {
    it('are kept', () => {
        const zooms = { lands: 50, parks: 110, clips: 30 };
        expect(decodeSettings(encodeSettings({ zooms }))).toEqual({ zooms });
        expect(decodeSettings('z_50__')).toEqual({ zooms: { lands: 50 } });
        expect(decodeSettings('z_no')).toEqual({});
    });
});
