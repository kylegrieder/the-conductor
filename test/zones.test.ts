import { describe, expect, it } from 'vitest';

import { createZones, landColour, type Zone } from '../page/scene/zones';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';

const { zoneAt } = createZones(RESORT);
const zoneOf = (name: string) => {
    const id = RIDES.find((ride) => ride.name === name)?.id;
    const ride = RESORT.rides.find((known) => known.id === id);
    return ride ? zoneAt(ride.x, ride.z) : undefined;
};

describe('zones', () => {
    it('has a colour for every land', () => {
        expect(RIDES.filter(({ land }) => !landColour(land))).toEqual([]);
    });

    it.each<[string, number, number, Zone]>([
        ['the Emporium', -2, -18, 'street'],
        ['the Jolly Holiday Bakery', -3.5, -27.1, 'street'],
        ['its back room', -3.9, -27.8, 'street'],
        ['Guest Relations', -7, -7.2, 'street'],
        ['the Plaza Inn', 6, -28, 'street'],
        ['the Tiki Room', -5.4, -28.4, 'adventure'],
        ['the Haunted Mansion', -29.4, -29.1, 'orleans'],
        ['the Golden Horseshoe', -11, -31.5, 'frontier'],
        ['the Smugglers Run', -22, -68, 'galaxy'],
        ['Village Haus', -5, -51, 'fantasy'],
        ['Minnie’s House', -0.2, -71.8, 'toon'],
        ['Star Tours', 12, -29, 'tomorrow'],
        ['Elias & Company', 3, 12, 'buena'],
        ['Disney Animation', 13, 19, 'hollywood'],
        ['Pym Test Kitchen', 12, 25, 'avengers'],
        ['Flo’s V8 Café', -1.9, 39.1, 'cars'],
        ['the Cozy Cones', 3, 33.7, 'cars'],
        ['Cocina Cucamonga', -12.6, 39.8, 'fransokyo'],
        ['the Lamplight Lounge', -18.2, 42.7, 'pier'],
        ['Paradise Garden Grill', -42, 33, 'paradise'],
        ['Smokejumpers Grill', -6, 12, 'grizzly'],
        ['Grizzly Peak', -7.5, 21.5, 'grizzly'],
        ['Carthay Circle', 0.7, 19, 'buena'],
        ['the Golden Vine Winery', -6, 27, 'vineyard'],
        ['Splitsville', -37, -6, 'downtown'],
        ['a kennel behind Galaxy’s Edge', -41.2, -78.1, 'plain'],
        ['the costume workshop', -9.9, -71.4, 'plain'],
        ['a backstage office', 14, -9, 'plain'],
        ['a hotel over the road', 23, 59, 'plain'],
    ])('puts %s in its own land', (_, x, z, zone) => {
        expect(zoneAt(x, z)).toBe(zone);
    });

    it('puts rides in the land they belong to', () => {
        expect(zoneOf('Dumbo the Flying Elephant')).toBe('fantasy');
        expect(zoneOf('Autopia')).toBe('tomorrow');
        expect(zoneOf('Big Thunder Mountain')).toBe('frontier');
        expect(zoneOf('Rise of the Resistance')).toBe('galaxy');
        expect(zoneOf('Pixar Pal-A-Round')).toBe('pier');
    });
});
