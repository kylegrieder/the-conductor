import { describe, expect, it } from 'vitest';

import { chooseArea, chooseRide } from '../page/controls';
import { subjectOf } from '../page/ride-panel';
import { placeAside, touched } from '../page/scene/area-names';
import { inReach } from '../page/scene/clip-markers';
import { AREAS, areaView, isBeyond, tierAt, ZOOMS, type AreaName } from '../page/scene/areas';
import { rideView, viewOf, WHOLE_RESORT } from '../page/scene/camera';
import { railroadCurve } from '../page/scene/railroad-line';
import { freshState, type AppState } from '../page/store';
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

describe('the stations', () => {
    const [railroad, monorail] = ['Disneyland Railroad', 'Disneyland Monorail'].map((label) =>
        AREAS.filter((area) => area.label === label),
    ) as [AreaName[], AreaName[]];
    const press = (state: AppState, area: AreaName) => ({ ...state, ...chooseArea(state, area) });

    it('name the railroad at all four, and the monorail where its ride has no name yet', () => {
        expect(railroad).toHaveLength(4);
        expect(monorail).toHaveLength(1);
        const track = railroadCurve(RESORT.railroad).getSpacedPoints(400);
        for (const { name, at } of railroad) {
            const away = track.map((spot) => Math.hypot(spot.x - at[0], spot.z - at[2]));
            expect(Math.min(...away), name).toBeLessThan(2);
        }
    });

    it('all open the card of their ride, and fly to the station that was pressed', () => {
        for (const area of [...railroad, ...monorail]) {
            const open = press(freshState(0), area);
            expect(subjectOf(open)?.title).toBe(area.label);
            expect(open).toMatchObject({ area: area.name, ride: area.ride });
        }
    });

    it('keep the card open from one station to the next, and close it on a second press', () => {
        const [first, second] = railroad;
        if (!first || !second) throw new Error('There are no stations');
        const next = press(press(freshState(0), first), second);
        expect(next).toMatchObject({ panel: 'ride', area: second.name });
        expect(subjectOf(press(next, second))).toBeUndefined();
    });

    it('give a ride without a place of its own somewhere to fly to', () => {
        const id = railroad[0]?.ride ?? '';
        expect(rideView(RESORT, id)).toBeUndefined();
        const chosen = { ...freshState(0), ...chooseRide(freshState(0), id) };
        expect(areaView(chosen.area)).toBeDefined();
    });

    it('list every stop on the card', () => {
        const [first] = railroad;
        if (!first) throw new Error('There are no stations');
        const rows = subjectOf(press(freshState(0), first))?.details(true).rows ?? [];
        const stops = rows.find(([label]) => label === 'Stations')?.[1] ?? '';
        expect(stops.split('; ')).toHaveLength(4);
        expect(rows.map(([label]) => label)).not.toContain('Land');
    });
});

describe('the names of the hotels', () => {
    const hotels = AREAS.filter(({ hasCard, ride }) => hasCard && !ride);

    it('show from the lands inwards, but not over the whole resort', () => {
        expect(hotels).toHaveLength(3);
        for (const { tiers } of hotels) expect(tiers).toEqual(['rides', 'lands']);
    });

    it('stand over the hotels themselves', () => {
        const inside = {
            'Disneyland Hotel': [-84.1, -66, -11.1, 17.9],
            'Grand Californian Hotel': [-42.4, -13.1, 3.7, 27.7],
            'Pixar Place Hotel': [-61.3, -48.5, 26.4, 39],
        } as const;
        for (const [name, [west, east, north, south]] of Object.entries(inside)) {
            const [x, , z] = named(name).at;
            expect(x > west && x < east && z > north && z < south, name).toBe(true);
        }
    });

    it('open a card about the hotel, which a second press closes', () => {
        const hotel = named('Pixar Place Hotel');
        const before = { ...freshState(0), ride: 'x', panel: 'ride' } as const;
        const open = { ...before, ...chooseArea(before, hotel) };
        expect(open).toMatchObject({ area: hotel.name, ride: undefined, panel: 'ride' });
        expect(subjectOf(open)?.title).toBe('Pixar Place Hotel');
        const closed = { ...open, ...chooseArea(open, hotel) };
        expect(subjectOf(closed)).toBeUndefined();
    });

    it('all have facts, and give way to a ride or a land', () => {
        for (const hotel of hotels) {
            const open = { ...freshState(0), ...chooseArea(freshState(0), hotel) };
            const rows = subjectOf(open)?.details(true).rows ?? [];
            expect(rows.map(([label]) => label)).toEqual(['Style', 'Rooms', 'Opened', 'Dining']);
            const left = { ...open, ...chooseArea(open, named('Cars Land')) };
            expect(subjectOf(left)).toBeUndefined();
            const ride = RESORT.rides[0]?.id ?? '';
            expect(subjectOf({ ...open, ...chooseRide(open, ride) })?.key).toBe(ride);
        }
    });

    it('are drawn above the card on a phone', () => {
        const [plain, lifted] = [false, true].map((up) => areaView('Pixar Place Hotel', up));
        expect(lifted?.z).toBeGreaterThan((plain?.z ?? 0) + 5);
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

describe('the name of a park that something is in the way of', () => {
    const screen = { width: 800, height: 600 };
    const box = { id: 'a park', x: 400, y: 300, width: 200, priority: 0 };
    const panel = { left: 430, top: 200, right: 800, bottom: 400 };

    it('steps aside, and goes back once there is room again', () => {
        const aside = placeAside(box, undefined, screen, [panel]);
        expect(aside.box.x + box.width / 2).toBeLessThanOrEqual(panel.left);
        expect(aside.aside).toBeDefined();
        const back = placeAside(box, aside.aside, screen, []);
        expect(back.box).toMatchObject({ x: box.x, y: box.y });
    });

    it('does not hop back while the way is only just clear', () => {
        const low = { left: 0, top: 305, right: 800, bottom: 400 };
        const before = { right: 0, down: -36 };
        expect(placeAside(box, before, screen, [low]).aside).toEqual(before);
    });
});

describe('a tap by a name', () => {
    const name = { left: 100, top: 100, right: 200, bottom: 119 };
    const below = { left: 100, top: 150, right: 200, bottom: 169 };

    it('counts if it only just misses', () => {
        expect(touched({ x: 150, y: 128 }, [name, undefined])).toBe(0);
        expect(touched({ x: 150, y: 145 }, [name, below])).toBe(1);
    });

    it('does not count further away', () => {
        expect(touched({ x: 150, y: 260 }, [name, below])).toBe(-1);
        expect(touched({ x: 260, y: 110 }, [name, undefined])).toBe(-1);
    });
});

describe('a window onto a video', () => {
    it('stays while it is watched, however far the camera goes', () => {
        expect(inReach(500, 0, { shown: true, inUse: true })).toBe(true);
        expect(inReach(500, 40, { shown: true, inUse: false })).toBe(false);
    });

    it('does not blink where it goes out of reach', () => {
        expect(inReach(41, 40, { shown: false, inUse: false })).toBe(false);
        expect(inReach(41, 40, { shown: true, inUse: false })).toBe(true);
    });
});
