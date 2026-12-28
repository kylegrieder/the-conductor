import { describe, expect, it, vi } from 'vitest';

import { addDay, digestDay, dueDate, type DayDigest } from '../functions/src/records/digest';
import { updateRecords, type RecordStore } from '../functions/src/records/update';
import type { Reading } from '../functions/src/feed/types';
import { CLOSED, DOWN, OPEN_NO_WAIT } from '../shared/contract';
import { EMPTY_BOOK, type RecordBook } from '../shared/record-book';
import { RIDES } from '../shared/rides';

const [MINUTE, HOUR] = [60_000, 3_600_000];
const DATE = '2026-12-27';
const MIDNIGHT = Date.parse('2026-12-27T08:00:00Z');
const at = (hour: number) => MIDNIGHT + hour * HOUR;
const inPark = (park: string) => RIDES.filter((ride) => ride.park === park).map(({ id }) => id);
const [star = '', second = '', ...others] = inPark('dl');

const day = (rideId: string, ...values: readonly (readonly [hour: number, value: number])[]) =>
    values.map(([hour, value]): Reading => ({ rideId, at: at(hour), value }));
// Enough rides for the park to count as open from 8 am to midnight.
const openDay = (ids: readonly string[]) =>
    ids.slice(0, 6).flatMap((id) => day(id, [0, CLOSED], [8, 20], [24, CLOSED]));
const crowd = openDay(others);
const NO_GAPS = { dl: [], dca: [] };
const digest = (...readings: readonly Reading[][]) =>
    digestDay(DATE, [...crowd, ...readings.flat()], NO_GAPS, true);

describe('a day in the record book', () => {
    it('keeps the longest wait and when it was first posted', () => {
        const { rides, longest } = digest(day(star, [0, CLOSED], [8, 30], [13, 95], [15, 40]));
        expect(rides[star]?.longest).toEqual({ wait: 95, at: at(13) });
        expect(longest).toEqual({ ride: star, wait: 95, at: at(13) });
    });

    it('averages what was posted while the park was open', () => {
        const { average, rides } = digest(day(star, [0, CLOSED], [8, 20], [16, 60], [24, CLOSED]));
        expect(rides[star]?.average).toBe(40);
        expect(average.dl).toBeCloseTo((20 * 6 + 40) / 7, 1);
        expect(average.dca).toBeNull();
    });

    it('holds an average for each hour, and nothing for the hours it was shut', () => {
        const { hours } = digest(day(star, [0, CLOSED], [9, 20], [9.5, 40])).rides[star] ?? {};
        expect(hours).toHaveLength(24);
        expect([hours?.[8], hours?.[9], hours?.[10]]).toEqual([null, 30, 40]);
    });

    it('counts breakdowns, but not a night spent out of order', () => {
        const broken = day(star, [0, DOWN], [8, 20], [10, DOWN], [11, 20], [12, DOWN], [12.5, 25]);
        expect(digest(broken).rides[star]).toMatchObject({ breakdowns: 2, down: 90 });
        const overnight = day(star, [0, DOWN], [8, 20]);
        expect(digest(overnight).rides[star]).toMatchObject({ breakdowns: 0, down: 0 });
    });

    it('does not guess at the time that nothing was recorded', () => {
        const readings = [...crowd, ...day(star, [8, 90], [12, 20])];
        const gaps = { ...NO_GAPS, dl: [{ from: at(9), to: at(12) }] };
        const { hours } = digestDay(DATE, readings, gaps, true).rides[star] ?? {};
        expect([hours?.[8], hours?.[10], hours?.[12]]).toEqual([90, null, 20]);
    });

    it('keeps a wait that came and went between two samples, and the minute it was posted', () => {
        const minute = 1 / 60;
        const brief = day(star, [8, 20], [9 + minute, 200], [9 + 3 * minute, 20]);
        expect(digest(brief).rides[star]?.longest).toEqual({ wait: 200, at: at(9 + minute) });
        const gaps = { ...NO_GAPS, dl: [{ from: at(9), to: at(10) }] };
        const unsure = digestDay(DATE, [...crowd, ...brief], gaps, true);
        expect(unsure.rides[star]?.longest?.wait).toBe(20);
    });

    it('does not count a wait posted before its park opened', () => {
        const early = day(star, [6, 300], [7, 45], [9, 20]);
        expect(digest(early).rides[star]?.longest).toEqual({ wait: 45, at: at(8) });
    });

    it('keeps a gap in one park out of the other', () => {
        const [ride = ''] = inPark('dca');
        const readings = [...crowd, ...openDay(inPark('dca')), ...day(ride, [10, 80], [11, 20])];
        const gaps = { ...NO_GAPS, dl: [{ from: at(4), to: at(27) }] };
        expect(digestDay(DATE, readings, gaps, true).rides[ride]?.longest?.wait).toBe(80);
    });

    it('is as long as the day is when the clocks change', () => {
        const start = Date.parse('2026-10-31T07:00:00Z');
        const readings = others.slice(0, 6).flatMap((rideId) => [
            { rideId, at: start + 9 * HOUR, value: 20 },
            { rideId, at: start + 28.5 * HOUR, value: 70 },
        ]);
        expect(digestDay('2026-10-31', readings, NO_GAPS, true).longest.wait).toBe(70);
    });

    it('is refused when no park was open, so that it is asked for again', () => {
        expect(() => digestDay(DATE, day(star, [8, OPEN_NO_WAIT]), NO_GAPS, true)).toThrow();
    });

    it('is refused when one park is missing, until there is no more time to ask', () => {
        expect(() => digestDay(DATE, crowd, NO_GAPS)).toThrow();
        expect(digestDay(DATE, [...crowd, ...openDay(inPark('dca'))], NO_GAPS).average.dca).toBe(
            20,
        );
        expect(digestDay(DATE, crowd, NO_GAPS, true).average.dca).toBeNull();
    });

    it('leaves the small hours to the evening they belong to', () => {
        const late = others.slice(0, 6).flatMap((id) => day(id, [0, 45], [1, CLOSED], [8, 20]));
        const stuck = day(star, [0, 30], [0.5, DOWN], [8, 20]);
        const { rides } = digestDay(DATE, [...late, ...stuck], NO_GAPS, true);
        expect(rides[star]).toMatchObject({ breakdowns: 0, down: 0, average: 20 });
        const party = others.slice(0, 6).flatMap((id) => day(id, [8, 20], [25, 90], [26, CLOSED]));
        expect(digestDay(DATE, party, NO_GAPS, true).longest).toMatchObject({
            wait: 90,
            at: at(25),
        });
    });
});

describe('the record book', () => {
    const made = (date: string, wait: number): DayDigest => ({
        ...digest(day(star, [8, wait])),
        date,
    });

    it('keeps the longest wait of each ride, whichever day comes first', () => {
        const days = [made('2026-12-26', 50), made('2026-12-27', 80), made('2026-12-25', 60)];
        const book = days.reduce(addDay, EMPTY_BOOK);
        expect(book.days.map(({ date }) => date)).toEqual([
            '2026-12-25',
            '2026-12-26',
            '2026-12-27',
        ]);
        expect(book.rides[star]).toMatchObject({ days: 3, longest: { wait: 80 } });
        expect(book.rides[second]).toBeUndefined();
    });

    it('counts no day twice', () => {
        const once = addDay(EMPTY_BOOK, made(DATE, 50));
        expect(addDay(once, made(DATE, 50))).toBe(once);
    });

    it('asks for the oldest day it lacks, once that day is well over', () => {
        const held = { ...EMPTY_BOOK, days: [made('2026-12-22', 50), made('2026-12-24', 50)] };
        expect(dueDate(held, {}, at(24 + 5), 6)).toBe('2026-12-23');
        const all = ['22', '23', '24', '25', '26'].map((d) => made(`2026-12-${d}`, 50));
        const book = { ...EMPTY_BOOK, days: all };
        expect(dueDate(book, {}, at(24 + 5), 6)).toBeUndefined();
        expect(dueDate(book, {}, at(24 + 7), 6)).toBe(DATE);
    });

    it('asks first for the days that anyone may read, in case the key has stopped working', () => {
        const now = at(24 + 7);
        expect(dueDate(EMPTY_BOOK, {}, now, 29)).toBe('2026-12-22');
        const recent = ['22', '23', '24', '25', '26', '27'].map((d) => made(`2026-12-${d}`, 50));
        expect(dueDate({ ...EMPTY_BOOK, days: recent }, {}, now, 29)).toBe('2026-11-29');
    });

    it('leaves a day that failed alone for an hour', () => {
        const now = at(24 + 5);
        expect(dueDate(EMPTY_BOOK, { '2026-12-22': now - 10 * MINUTE }, now, 6)).toBe('2026-12-23');
        expect(dueDate(EMPTY_BOOK, { '2026-12-22': now - 61 * MINUTE }, now, 6)).toBe('2026-12-22');
    });
});

describe('keeping the record book', () => {
    const now = at(24 + 7);
    const entity = (date: string) => (id: string) => ({
        ...{ id, name: id, entityType: 'ATTRACTION' },
        history: [
            {
                time: `${date}T17:00:00Z`,
                status: 'OPERATING',
                queue: { STANDBY: { waitTime: 35 } },
            },
        ],
    });
    const client = (history: (park: string, date: string) => Promise<unknown>) => ({
        history: vi.fn(history),
        knownGaps: async () => [],
    });
    function memory() {
        const saved: { book: RecordBook; tried: Record<string, number>; days: DayDigest[] } = {
            ...{ book: EMPTY_BOOK, tried: {}, days: [] },
        };
        const store: RecordStore = {
            load: async () => ({ book: saved.book, tried: saved.tried }),
            save: async ({ book, tried }, added) => {
                Object.assign(saved, { book, tried });
                if (added) saved.days.push(added);
            },
            snapshot: async () => JSON.stringify(saved.book),
        };
        return { saved, store };
    }

    it('adds one day at a time, and then rests', async () => {
        const { saved, store } = memory();
        const live = client(async (park, date) => ({
            entities: inPark(park).map(entity(date)),
        }));
        for (let i = 0; i < 6; i++) await updateRecords(live, store, now, 6);
        expect(saved.book.days).toHaveLength(6);
        expect(saved.days).toHaveLength(6);
        live.history.mockClear();
        await updateRecords(live, store, now, 6);
        expect(live.history).not.toHaveBeenCalled();
    });

    it('reads the next date as well, for the hours past midnight', async () => {
        const { store } = memory();
        const live = client(async (park, date) => ({
            entities: inPark(park).map(entity(date)),
        }));
        await updateRecords(live, store, now, 6);
        expect(live.history.mock.calls.map(([, date]) => date).sort()).toEqual([
            ...['2026-12-22', '2026-12-22'],
            ...['2026-12-23', '2026-12-23'],
        ]);
    });

    it('carries on after a day that cannot be read', async () => {
        const { saved, store } = memory();
        const live = client(async (park, date) => {
            if (date === '2026-12-22') throw new Error('gone');
            return { entities: inPark(park).map(entity(date)) };
        });
        await updateRecords(live, store, now, 6);
        await updateRecords(live, store, now, 6);
        expect(saved.book.days.map(({ date }) => date)).toEqual(['2026-12-23']);
    });

    it('never loses the book when reading it fails', async () => {
        const { store } = memory();
        const save = vi.fn(store.save);
        const broken = { ...store, save, load: async () => Promise.reject(new Error('offline')) };
        await updateRecords(
            client(async () => ({})),
            broken,
            now,
            6,
        );
        expect(save).not.toHaveBeenCalled();
    });
});
