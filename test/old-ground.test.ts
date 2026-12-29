import { describe, expect, it } from 'vitest';

import { FREEWAY, isCleared } from '../page/1955/groves';
import type { OldPark } from '../page/1955/old-park';
import { bays, parkedCars } from '../page/1955/outside';
import packed from '../page/map/1955.json';
import { unpackMap } from '../page/map/packed-map';
import { contains, points } from '../page/scene/outline';

const park = unpackMap<OldPark>(packed);
const kindAt = (x: number, z: number) =>
    park.areas.findLast(({ outline }) => contains(points(outline), x, z))?.kind;

describe('the ground of 1955', () => {
    it('is red concrete in Town Square, along Main Street and round the hub', () => {
        expect(kindAt(-2.8, -13)).toBe('rose');
        expect(kindAt(-0.3, -22)).toBe('rose');
        expect(park.ways.filter(({ kind }) => kind === 'rose')).toHaveLength(2);
    });

    it('is dark asphalt before the gates', () => {
        expect(kindAt(0.4, -4)).toBe('asphalt');
    });

    it('parks only a few cars on the side lots that were still bare earth', () => {
        expect(park.earthLots).toHaveLength(2);
        const cars = parkedCars(park);
        const share = (lot: OldPark['lots'][number]) =>
            cars.filter(([x, z]) => contains(points(lot), x, z)).length / bays(lot).length;
        for (const lot of park.earthLots) expect(share(lot)).toBeLessThan(0.3);
        for (const lot of park.lots.slice(0, 2)) expect(share(lot)).toBeGreaterThan(0.7);
    });
});

describe('the roads round the park of 1955', () => {
    it('keep orange trees off the freeway and the strip down to Katella', () => {
        const [[ax, az], [bx, bz]] = FREEWAY;
        for (const share of [0.45, 0.5, 0.55])
            expect(isCleared(ax + (bx - ax) * share, az + (bz - az) * share)).toBe(true);
        for (const z of [26, 40, 60]) expect(isCleared(4, z)).toBe(true);
        expect(isCleared(20, 40)).toBe(false);
    });
});
