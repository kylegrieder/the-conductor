import { describe, expect, it } from 'vitest';

import { press } from '../page/controls';
import { quietestDays, weeksOf } from '../page/crowd-days';
import { freshState } from '../page/store';

const day = (date: string, level: number) => ({ date, level, low: level, high: level });
const DAYS = [
    day('2026-12-27', 9),
    day('2026-12-28', 10),
    day('2026-12-29', 8),
    day('2026-12-31', 10),
    day('2027-01-01', 7),
    day('2027-01-04', 3),
];
const TODAY = '2026-12-28';

describe('the crowd calendar', () => {
    it('lays the days ahead out in weeks from Sunday to Saturday', () => {
        const weeks = weeksOf(DAYS, TODAY);
        expect(weeks.map(({ length }) => length)).toEqual([7, 7]);
        const labels = weeks.map((week) => week.map((cell) => cell?.label ?? ''));
        expect(labels).toEqual([
            ['', 'Dec 28', '29', '', '31', 'Jan 1', ''],
            ['', '4', '', '', '', '', ''],
        ]);
        expect(weeks.flat().filter((cell) => cell?.isToday)).toHaveLength(1);
    });

    it('has no weeks when nothing ahead is known', () => {
        expect(weeksOf([], TODAY)).toEqual([]);
        expect(weeksOf([day('2026-12-27', 9)], TODAY)).toEqual([]);
    });

    it('names the quietest days for both parks together, soonest first', () => {
        const dca = [day('2026-12-29', 1), day('2027-01-01', 9), day('2027-01-04', 4)];
        expect(quietestDays({ dl: DAYS, dca }, TODAY)).toEqual([
            'Tue, Dec 29',
            'Fri, Jan 1',
            'Mon, Jan 4',
        ]);
        expect(quietestDays({ dl: [day(TODAY, 1)], dca: [day(TODAY, 1)] }, TODAY)).toEqual([]);
    });

    it('opens in place of another panel, and closes again', () => {
        const state = { ...freshState(0), panel: 'hood' } as const;
        const open = { ...state, ...press(state, 'calendar') };
        expect(open.panel).toBe('calendar');
        expect(press(open, 'calendar').panel).toBeUndefined();
    });
});
