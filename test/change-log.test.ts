import { describe, expect, it } from 'vitest';

import { daysOf, oneAtATime } from '../page/change-log-panel';
import { changesIn, withoutYears } from '../tools/change-log';
import { LAST_PAST, PAST } from '../tools/change-log-past';

const merge = (number: number, title: string, date = '2026-12-31T15:18:06-07:00') =>
    `${date}\x1fabc def\x1fMerge pull request #${number} from someone/a-branch\n\n${title}\n\x1e\n`;
const read = (log: string) => changesIn(log, () => 'feat: lay the first rail', [], 0);
const titles = (log: string) => read(log).map(({ title }) => title);

describe('the change log', () => {
    it('takes the number, day and title of each pull request from its merge', () => {
        expect(read(merge(900, 'Add a tram'))).toEqual([
            { number: 900, day: '2026-12-31', title: 'Add a tram' },
        ]);
    });

    it('goes by the day in Anaheim', () => {
        const late = merge(900, 'Add a tram', '2027-01-01T07:30:00+00:00');
        expect(read(late)[0]?.day).toBe('2026-12-31');
    });

    it('drops the prefixes that only developers read', () => {
        expect(titles(merge(900, 'feat(map): add a tram'))).toEqual(['Add a tram']);
        expect(titles(merge(901, 'fix!: stop the tram'))).toEqual(['Stop the tram']);
    });

    it('leaves out what visitors would never notice', () => {
        const log = ['docs: explain', 'chore: tidy', 'ci: wait', 'test: count', 'refactor: move']
            .map((title, i) => merge(900 + i, title))
            .join('');
        expect(titles(log)).toEqual([]);
    });

    it('goes by the first commit where the merge has no title', () => {
        expect(titles(merge(900, '') + merge(899, 'Add a tram'))).toEqual([
            'Lay the first rail',
            'Add a tram',
        ]);
    });

    it('puts what is new before the known past, and tells nothing twice', () => {
        const log = merge(900, 'Add a tram') + merge(899, 'Another name for it');
        const all = changesIn(log, () => '', [[899, '2026-12-30', 'Lay the rails']], 899);
        expect(all.map(({ title }) => title)).toEqual(['Add a tram', 'Lay the rails']);
    });

    it('says nothing of a year that is not public', () => {
        const log = merge(900, 'Add the trams of 2001') + merge(901, 'Add a tram');
        expect(withoutYears(read(log), ['2001']).map(({ title }) => title)).toEqual(['Add a tram']);
        expect(withoutYears(read(log), [])).toHaveLength(2);
    });

    it('skips merges of anything but a pull request', () => {
        expect(titles('2026-12-31T15:18:06-07:00\x1fabc def\x1fMerge abc into def\n\x1e')).toEqual(
            [],
        );
        expect(titles('')).toEqual([]);
    });

    it('knows the past newest first, each change once', () => {
        const days = PAST.map(([, day]) => day);
        expect(days).toEqual(days.toSorted().toReversed());
        expect(new Set(PAST.map(([number]) => number)).size).toBe(PAST.length);
        expect(Math.max(...PAST.map(([number]) => number))).toBeLessThanOrEqual(LAST_PAST);
    });

    it('asks once while an answer is on its way, and again after that', async () => {
        let asked = 0;
        const answers: ((answer: string) => void)[] = [];
        const ask = oneAtATime(() => {
            asked++;
            return new Promise<string>((resolve) => answers.push(resolve));
        });
        const both = Promise.all([ask(), ask()]);
        expect(asked).toBe(1);
        answers[0]?.('the log');
        expect(await both).toEqual(['the log', 'the log']);
        void ask();
        expect(asked).toBe(2);
    });

    it('is shown a day at a time', () => {
        const log =
            merge(902, 'C', '2027-01-01T12:00:00-08:00') + merge(901, 'B') + merge(900, 'A');
        const days = daysOf(read(log));
        expect(days.map(({ name, changes }) => [name, changes.length])).toEqual([
            ['January 1, 2027', 1],
            ['December 31, 2026', 2],
        ]);
    });
});
