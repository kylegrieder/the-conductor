import { describe, expect, it } from 'vitest';

import { FACTS } from '../page/1955/facts';
import { onPlot } from '../page/1955/plots';
import { BOARDS, HANGING } from '../page/1955/shop-signs';
import { SHOPS } from '../page/1955/shops';
import { priceText } from '../page/1955/tickets';
import packed from '../page/map/1955.json';
import { unpackMap } from '../page/map/packed-map';
import type { OldPark } from '../page/1955/old-park';

const names = SHOPS.flatMap(({ fronts }) => fronts.map(({ name }) => name));

describe('the shops of Main Street in 1955', () => {
    it('stand in the order that photographs of the east side show', () => {
        const order = [
            'Wonderland Music',
            'Tobacconist',
            'Main Street Cinema',
            'Yale & Towne',
            'Swift Market House',
            'Gibson greeting cards',
            'Blue Bird Shoes',
            'Eastman Kodak',
            'Intimate Apparel',
            'Ruggles China',
            'Plaza Apartments',
        ];
        const places = order.map((name) => names.indexOf(name));
        expect(places).not.toContain(-1);
        expect(places).toEqual(places.toSorted((a, b) => a - b));
    });

    it('hold none that opened later', () => {
        expect(names.join()).not.toMatch(/Magic Shop/);
    });

    it('have every sign on a shop that is there', () => {
        for (const name of [...Object.keys(BOARDS), ...Object.keys(HANGING)])
            expect(names, name).toContain(name);
    });
});

describe('the Flight Circle', () => {
    const park = unpackMap<OldPark>(packed);

    it('has a card and a place, with room kept clear of trees and guests', () => {
        expect(FACTS.find(({ id }) => id === 'flight-circle')?.opened).toBe('1955');
        const [x = 0, z = 0] = park.spots['flight-circle'] ?? [];
        expect(onPlot(x, z)).toBe(true);
        expect(onPlot(x + 0.9, z)).toBe(true);
        expect(onPlot(x + 1.6, z)).toBe(false);
    });
});

describe('the prices of 1955', () => {
    it('are given for what the ticket books did not cover', () => {
        expect(priceText('circus')).toContain('50¢');
        expect(priceText('parking-lot')).toContain('25¢');
        expect(priceText('main-street')).toContain('$1');
        expect(priceText('dumbo')).toBeUndefined();
    });
});
