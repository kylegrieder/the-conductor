import { describe, expect, it } from 'vitest';

import { parseCrowds, parseShowtimes, parseWaits } from '../functions/src/feed/parky';
import { PARKY_RIDES } from '../functions/src/feed/parky-rides';
import { FeedError } from '../functions/src/feed/types';
import { CLOSED, DOWN, NOT_OBSERVED, OPEN_NO_WAIT } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { parkyCrowds, parkyShows, parkyWaits } from './fixtures';

const NOW = Date.parse('2026-07-15T21:00:00Z');
const [ours = ''] = RIDES.map(({ id }) => id);
const theirs = PARKY_RIDES[ours] ?? '';

describe('the rides Parky knows', () => {
    it('are every ride on the page, each once and in its own park', () => {
        expect(Object.keys(PARKY_RIDES).sort()).toEqual(RIDES.map(({ id }) => id).sort());
        expect(new Set(Object.values(PARKY_RIDES)).size).toBe(RIDES.length);
        const start = { dl: 'disneyland-park_', dca: 'disney-california-adventure_' };
        for (const { id, park } of RIDES) {
            expect(PARKY_RIDES[id]?.startsWith(start[park]), id).toBe(true);
        }
    });
});

describe("Parky's waits", () => {
    const valueOf = (status: string, wait: number | null) =>
        parseWaits(parkyWaits([{ ride_id: theirs, status, wait_minutes: wait }]), NOW)[0]?.value;

    it('are read under the id that the page knows the ride by', () => {
        const readings = parseWaits(parkyWaits([{ ride_id: theirs, wait_minutes: 35 }]), NOW);
        expect(readings).toEqual([{ rideId: ours, at: NOW, value: 35 }]);
    });

    it('tell every state apart', () => {
        expect(valueOf('OPERATING', null)).toBe(OPEN_NO_WAIT);
        expect(valueOf('DOWN', null)).toBe(DOWN);
        expect(valueOf('CLOSED', null)).toBe(CLOSED);
        expect(valueOf('REFURBISHMENT', null)).toBe(CLOSED);
        expect(valueOf('UNKNOWN', null)).toBe(NOT_OBSERVED);
        expect(valueOf('unavailable', null)).toBe(NOT_OBSERVED);
    });

    it('leave out what the page has no ride for', () => {
        expect(parseWaits(parkyWaits([{ ride_id: 'disneyland-park_new' }]), NOW)).toEqual([]);
    });

    it('are refused when Parky itself has nothing live', () => {
        const rides = [{ ride_id: theirs }];
        for (const over of [{ data_status: 'unavailable' }, { data_age_seconds: 3600 }]) {
            expect(() => parseWaits(parkyWaits(rides, over), NOW)).toThrow(FeedError);
        }
        expect(() => parseWaits({ error: 'rights_unavailable' }, NOW)).toThrow(FeedError);
    });
});

describe("Parky's shows and crowds", () => {
    it('keep the times of shows but not of greetings', () => {
        const start = '2026-07-16T04:00:00.000Z';
        const payload = parkyShows([
            { name: 'Fantasmic!', starts: [start, 'soon'] },
            { name: 'Meet a Mouse Parade', starts: [start], type: 'meet' },
        ]);
        expect(parseShowtimes(payload)).toEqual([
            { name: 'Fantasmic!', starts: [Date.parse(start)] },
        ]);
    });

    it('keep each believable day of crowds', () => {
        const days = parseCrowds(
            parkyCrowds([
                ['2026-07-15', 7],
                ['tomorrow', 5],
                ['2026-07-17', 44],
                ['2026-07-18', 4.6],
            ]),
        );
        expect(days).toEqual([
            { date: '2026-07-15', level: 7, low: 6, high: 8 },
            { date: '2026-07-18', level: 5, low: 4, high: 6 },
        ]);
        expect(() => parseCrowds({})).toThrow(FeedError);
    });
});
