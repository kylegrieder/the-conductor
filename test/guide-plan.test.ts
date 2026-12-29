import { describe, expect, it } from 'vitest';

import { dateOf, momentOn } from '../functions/src/guide/plan';
import { createReferences } from '../functions/src/guide/references';
import { runTool } from '../functions/src/guide/tools';
import { readEvents } from '../page/guide-client';
import { CLOSED, DOWN } from '../shared/contract';
import { NO_RIDE_DATA, type RideData } from '../shared/ride-data';
import { RIDES } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;
const idOf = (name: string) => RIDES.find((ride) => ride.name === name)?.id ?? '';
const [space, thunder, haunted] = ['Space Mountain', 'Big Thunder Mountain', 'Haunted Mansion'].map(
    idOf,
) as [string, string, string];
const NAMES = ['Space Mountain', 'Big Thunder Mountain'];

const hourly = (id: string, waits: readonly number[]) => ({
    id,
    points: waits.map((wait, i) => ({ at: NOW + (i + 1) * HOUR, wait })),
});
const today = makeSnapshot({
    rides: [
        { id: space, series: flatSeries(40) },
        { id: thunder, series: flatSeries(DOWN) },
    ],
    // As the live forecast does, this starts at the next full hour.
    forecast: [hourly(space, [90, 90, 90, 90]), hourly(thunder, [30, 32, 30, 30])],
});
const nextDay: RideData = {
    ...NO_RIDE_DATA,
    records: Object.fromEntries(
        [space, thunder].map((id, i) => [
            id,
            {
                at: NOW,
                days: [
                    {
                        date: '2026-07-16',
                        hours: [8, 9, 10, 11].map((hour) => ({ hour, wait: 10 + i * 20 })),
                    },
                ],
            },
        ]),
    ),
};

function plan(
    input: object,
    over: { snapshot?: typeof today; now?: number; rideData?: RideData } = {},
) {
    const references = createReferences();
    const context = {
        ...{ snapshot: today, rideData: nextDay, now: NOW, viewingAt: NOW, references },
        ...over,
    };
    const result = runTool('plan_day', input, context);
    const filled = result.content.replace(/\{\{w\d+\}\}/g, (ref) => references.filler().push(ref));
    return { ...result, filled };
}

describe('a plan from Mickey', () => {
    it('starts now, before a line grows, and shows the whole of it', () => {
        const { plan: made, scene, filled } = plan({ rides: NAMES });
        expect(made?.day).toBe('today');
        expect(made?.stops[0]).toEqual({ ride: space, at: NOW, wait: 40 });
        expect(scene).toEqual({ kind: 'route', rides: [space, thunder] });
        expect(filled).toContain('Space Mountain (forecast: about 40 min at 2:00 pm)');
        expect(filled).toContain('"right_now":"down"');
        expect(made?.stops[1]).toMatchObject({ ride: thunder, trouble: 'down' });
    });

    it('names what does not fit', () => {
        const { plan: made, filled } = plan({
            rides: [...NAMES, 'Haunted Mansion'],
            until: '15:00',
        });
        expect(made?.stops).toHaveLength(1);
        const { left_out: leftOut } = JSON.parse(filled);
        expect(leftOut).toEqual([
            { ride: 'Space Mountain', why: 'not enough time' },
            { ride: 'Haunted Mansion', why: 'nothing forecasts its waits' },
        ]);
        expect(made?.left).toContain(haunted);
    });

    it('says when a ride is left out because it is not running', () => {
        const snapshot = { ...today, forecast: today.forecast.filter(({ id }) => id === space) };
        const { filled } = plan({ rides: NAMES }, { snapshot });
        expect(JSON.parse(filled).left_out).toEqual([
            { ride: 'Big Thunder Mountain', why: 'down right now' },
        ]);
    });

    it('leaves it to Mickey to say that the end is a guess', () => {
        expect(JSON.parse(plan({ rides: NAMES }).filled).finishes_around).toMatch(/^\d+:\d\d pm/);
    });

    it('turns to tomorrow once nothing is left of today', () => {
        const over = {
            snapshot: makeSnapshot({
                rides: [{ id: space, series: flatSeries(CLOSED) }],
                updatedAt: NOW + 9 * HOUR,
            }),
            now: NOW + 9 * HOUR,
        };
        const { plan: made, filled } = plan({ rides: NAMES }, over);
        expect(made?.day).toBe('tomorrow');
        expect(made?.stops[0]?.at).toBe(Date.parse('2026-07-16T15:00:00Z'));
        expect(filled).toContain('8:00 am tomorrow');
    });

    it('starts when the visitor arrives', () => {
        const { plan: made } = plan({ rides: NAMES, day: 'tomorrow', start: '09:30' });
        expect(made?.stops[0]?.at).toBe(Date.parse('2026-07-16T16:30:00Z'));
    });

    it('reads midnight as the end of the day, and says so when nothing fits', () => {
        expect(plan({ rides: NAMES, until: '00:00' }).plan?.stops).toHaveLength(2);
        const backwards = plan({ rides: NAMES, day: 'tomorrow', start: '11:00', until: '10:00' });
        expect(backwards.failed).toBe(true);
        expect(backwards.content).toContain('between the times given');
    });

    it('waits for a ride that opens later than the rest', () => {
        const [first, second] = [space, thunder].map((id) => nextDay.records[id]);
        if (!first || !second) throw new Error('The invented day has no rides');
        const late = second.days.map(({ date, hours }) => ({ date, hours: hours.slice(2) }));
        const rideData = {
            ...nextDay,
            records: { [space]: first, [thunder]: { ...second, days: late } },
        };
        const { plan: made } = plan({ rides: NAMES, day: 'tomorrow' }, { rideData });
        expect(made?.stops.map(({ at }) => at)).toEqual([
            Date.parse('2026-07-16T15:00:00Z'),
            Date.parse('2026-07-16T17:00:00Z'),
        ]);
        expect(made?.left).toEqual([]);
    });

    it('reads hour 24 as the midnight that ends the day', () => {
        const rideData: RideData = {
            ...NO_RIDE_DATA,
            records: {
                [space]: {
                    at: NOW,
                    days: [{ date: '2026-07-16', hours: [{ hour: 24, wait: 15 }] }],
                },
            },
        };
        const { plan: made } = plan({ rides: NAMES, day: 'tomorrow' }, { rideData });
        expect(made?.stops).toEqual([
            { ride: space, at: Date.parse('2026-07-17T07:00:00Z'), wait: 15 },
        ]);
    });

    it('trusts the forecast over a wait that was posted a while ago', () => {
        const old = { snapshot: { ...today, updatedAt: NOW - 40 * 60_000 } };
        expect(plan({ rides: NAMES }, old).plan?.stops.map(({ wait }) => wait)).not.toContain(40);
    });

    it('says when the start asked for has passed', () => {
        expect(plan({ rides: NAMES, start: '09:00' }).content).toContain('the plan begins now');
    });

    it('marks a ride that is shut while its park is open', () => {
        const rides = [
            { id: space, series: flatSeries(40) },
            { id: thunder, series: flatSeries(CLOSED) },
        ];
        const { plan: made } = plan({ rides: NAMES }, { snapshot: { ...today, rides } });
        expect(made?.stops.find(({ ride }) => ride === thunder)?.trouble).toBe('closed');
    });

    describe('late at night', () => {
        // 11:05 pm, with the park open until 1 am
        const LATE = Date.parse('2026-07-16T06:05:00Z');
        const MIDNIGHT = Date.parse('2026-07-16T07:00:00Z');
        const lateSnapshot = makeSnapshot({
            rides: [{ id: space, series: flatSeries(20) }],
            forecast: [{ id: space, points: [{ at: MIDNIGHT, wait: 15 }] }],
            updatedAt: LATE,
        });

        it('still plans the rest of the night', () => {
            const { plan: made } = plan({ rides: NAMES }, { snapshot: lateSnapshot, now: LATE });
            expect(made?.day).toBe('today');
            expect(made?.stops.map(({ ride }) => ride)).toEqual([space]);
        });

        it('reads a start after midnight as tonight', () => {
            const over = { snapshot: lateSnapshot, now: LATE };
            const { plan: made } = plan({ rides: NAMES, start: '00:15' }, over);
            expect(made?.stops[0]?.at).toBe(MIDNIGHT + HOUR / 4);
        });

        it('plans the coming day for somebody who asks in the small hours', () => {
            const now = MIDNIGHT + 2 * HOUR;
            const over = { snapshot: makeSnapshot({ updatedAt: now }), now };
            const { plan: made } = plan({ rides: NAMES, day: 'today' }, over);
            expect(made?.stops[0]?.at).toBe(Date.parse('2026-07-16T15:00:00Z'));
        });
    });

    it('fails in words when there is no forecast', () => {
        const none = plan({ rides: NAMES }, { snapshot: makeSnapshot() });
        expect(none.plan?.day ?? 'tomorrow').toBe('tomorrow');
        const past = plan({ rides: NAMES, until: '09:00', day: 'today' });
        expect(past.failed).toBe(true);
    });
});

describe('the clock of a plan', () => {
    it('is right on both sides of a clock change', () => {
        expect(momentOn('2026-11-01', '09:00')).toBe(Date.parse('2026-11-01T17:00:00Z'));
        expect(momentOn('2026-07-16', '09:00')).toBe(Date.parse('2026-07-16T16:00:00Z'));
        expect(dateOf('tomorrow', Date.parse('2026-11-01T13:00:00Z'))).toBe('2026-11-02');
        // Half past midnight still belongs to the park day before
        expect(dateOf('tomorrow', Date.parse('2026-11-01T07:30:00Z'))).toBe('2026-11-01');
    });
});

describe('a plan on its way to the page', () => {
    const read = async (plan: unknown) => {
        const body = new Response(`data: ${JSON.stringify({ type: 'plan', plan })}\n\n`).body;
        const events = [];
        if (body) for await (const event of readEvents(body)) events.push(event);
        return events;
    };

    it('arrives whole, or not at all', async () => {
        const whole = {
            day: 'today',
            stops: [{ ride: space, at: NOW, wait: 40 }],
            end: NOW,
            left: [haunted],
        };
        expect(await read(whole)).toEqual([{ type: 'plan', plan: whole }]);
        expect(await read({ ...whole, stops: [{ ride: space }] })).toEqual([]);
        expect(await read({ ...whole, day: 'someday' })).toEqual([]);
    });
});
