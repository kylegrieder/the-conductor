import { describe, expect, it } from 'vitest';

import { dressAt } from '../shared/seasons';

// Noon in Anaheim, whichever half of the year it is.
const on = (day: string) => dressAt(Date.parse(`${day}T20:00:00Z`));

describe('what the resort wears', () => {
    it.each([
        ['2024-08-22', undefined],
        ['2025-01-16', undefined],
        ['2025-01-17', 'lunar'],
        ['2025-02-16', 'lunar'],
        ['2025-02-17', undefined],
        ['2026-01-22', undefined],
        ['2026-01-23', 'lunar'],
        ['2026-02-22', 'lunar'],
        ['2026-02-23', undefined],
        ['2024-08-23', 'halloween'],
        ['2024-11-14', undefined],
        ['2024-11-15', 'winter'],
        ['2025-01-06', 'winter'],
        ['2025-01-07', undefined],
        ['2025-08-21', undefined],
        ['2025-08-22', 'halloween'],
        ['2025-11-13', undefined],
        ['2025-11-14', 'winter'],
        ['2026-01-07', 'winter'],
        ['2026-01-08', undefined],
        ['2026-08-20', undefined],
        ['2026-08-21', 'halloween'],
        ['2026-10-31', 'halloween'],
        ['2026-11-01', undefined],
        ['2026-11-13', 'winter'],
        ['2026-12-27', 'winter'],
        ['2027-01-06', 'winter'],
        ['2027-01-07', undefined],
        ['2027-01-21', undefined],
        ['2027-01-22', 'lunar'],
        ['2027-02-21', 'lunar'],
        ['2027-02-22', undefined],
        ['2027-07-04', undefined],
        ['2027-08-20', 'halloween'],
        ['2027-11-12', 'winter'],
    ])('on %s: %s', (day, season) => {
        expect(on(day).season).toBe(season);
    });

    it('works out years that Disney has not announced yet', () => {
        expect(on('2031-08-21').season).toBeUndefined();
        expect(on('2031-08-22').season).toBe('halloween');
        expect(on('2031-11-13').season).toBeUndefined();
        expect(on('2031-11-14').season).toBe('winter');
        expect(on('2032-01-06').season).toBe('winter');
        expect(on('2032-01-07').season).toBeUndefined();
    });

    it('dresses the Haunted Mansion from Halloween until just after the holidays', () => {
        for (const day of ['2026-01-11', '2026-08-21', '2026-11-05', '2026-12-25', '2027-01-10'])
            expect(on(day).mansion, day).toBe(true);
        for (const day of ['2026-01-12', '2026-08-20', '2027-01-11', '2027-05-01'])
            expect(on(day).mansion, day).toBe(false);
    });

    it("keeps “it's a small world” lit for a while after the holidays", () => {
        for (const day of ['2026-01-25', '2026-11-13', '2027-01-06', '2027-01-24'])
            expect(on(day).smallWorld, day).toBe(true);
        for (const day of ['2026-01-26', '2026-11-12', '2027-01-25', '2026-10-01'])
            expect(on(day).smallWorld, day).toBe(false);
    });

    it('changes at midnight in Anaheim, not in London', () => {
        expect(dressAt(Date.parse('2026-11-13T07:59:00Z')).season).toBeUndefined();
        expect(dressAt(Date.parse('2026-11-13T08:01:00Z')).season).toBe('winter');
    });
});
