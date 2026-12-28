import { describe, expect, it } from 'vitest';

import { barsFor, DAYS_DRAWN, extremesOf, longestWaits, mostStopped } from '../page/record-rows';
import type { DaySummary, RecordBook } from '../shared/record-book';
import { RIDES } from '../shared/rides';

const [first, second] = RIDES;
if (!first || !second) throw new Error('No rides');
const at = Date.parse('2026-12-27T21:00:00Z');
const day = (date: string, dl: number | null, dca: number | null): DaySummary => ({
    date,
    average: { dl, dca },
    longest: { ride: first.id, wait: 60, at },
});
const book: RecordBook = {
    version: 1,
    days: [],
    rides: {
        [first.id]: { days: 4, longest: { wait: 60, at }, downMinutes: 90, breakdowns: 3 },
        [second.id]: { days: 1, longest: { wait: 85, at }, downMinutes: 20, breakdowns: 1 },
        gone: { days: 1, longest: { wait: 300, at }, downMinutes: 0, breakdowns: 9 },
    },
};

describe('the record book on the page', () => {
    it('lists the longest waits of the rides it knows', () => {
        expect(longestWaits(book)).toEqual([
            { name: second.name, wait: 85, day: 'Dec 27, 2026' },
            { name: first.name, wait: 60, day: 'Dec 27, 2026' },
        ]);
    });

    it('ranks stops by how often they came, not by how long a ride was watched', () => {
        expect(mostStopped(book)).toEqual([
            { name: second.name, text: '1 time in 1 day, about 20 min each' },
            { name: first.name, text: '3 times in 4 days, about 30 min each' },
        ]);
    });

    it('draws both parks to one scale, leaving out days it does not know', () => {
        const days = [day('2026-12-26', 20, null), day('2026-12-27', 30, 40)];
        expect(barsFor(days, 'dl').map(({ share }) => share)).toEqual([0.5, 0.75]);
        expect(barsFor(days, 'dca')).toEqual([{ day: 'Dec 27, 2026', average: 40, share: 1 }]);
    });

    it('draws only the latest days', () => {
        const days = Array.from({ length: 90 }, (_, i) => day('2026-12-27', i, i));
        const bars = barsFor(days, 'dl');
        expect(bars).toHaveLength(DAYS_DRAWN);
        expect(bars.at(-1)?.average).toBe(89);
    });

    it('names a busiest and a quietest day once there are two', () => {
        const days = [day('2026-12-26', 20, null), day('2026-12-27', 30, 40)];
        expect(extremesOf(days, 'dl')).toMatchObject({
            busiest: { day: 'Dec 27, 2026' },
            quietest: { day: 'Dec 26, 2026' },
        });
        expect(extremesOf(days, 'dca')).toBeUndefined();
    });
});
