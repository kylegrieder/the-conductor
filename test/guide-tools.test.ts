import { describe, expect, it } from 'vitest';

import { createReferences, type References } from '../functions/src/guide/references';
import { runTool, TOOLS, type ToolContext } from '../functions/src/guide/tools';
import { CLOSED, DOWN, SAMPLES } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;
const idOf = (name: string) => RIDES.find((ride) => ride.name === name)?.id ?? '';
const space = idOf('Space Mountain');
const pooh = RIDES.find((ride) => ride.name.includes('Pooh'))?.id ?? '';
const matterhorn = RIDES.find((ride) => ride.name.includes('Matterhorn'))?.id ?? '';
const broken = Array.from({ length: SAMPLES }, (_, i) => (i >= 200 && i < 212 ? DOWN : 20));

const snapshot = makeSnapshot({
    rides: [
        { id: space, series: flatSeries(45, 60) },
        { id: pooh, series: broken },
        { id: matterhorn, series: flatSeries(CLOSED) },
    ],
    forecast: [
        {
            id: space,
            points: [
                { at: NOW + HOUR, wait: 50 },
                { at: NOW + 2 * HOUR, wait: 72 },
            ],
        },
    ],
    shows: [{ name: 'Fantasmic!', park: 'dl', at: NOW + 7 * HOUR, kind: 'show' }],
});

// Each reference is filled as if it began an answer, because a second one drops the ride's name.
const fillEach = (text: string, references: References) =>
    text.replace(/\{\{w\d+\}\}/g, (ref) => references.filler().push(ref));

function use(name: string, input: unknown = {}, viewingAt = NOW) {
    const references = createReferences();
    const context: ToolContext = { snapshot, now: NOW, viewingAt, references };
    const result = runTool(name, input, context);
    return { ...result, filled: fillEach(result.content, references) };
}

describe('guide tools', () => {
    it('gives every wait with a reference that carries its ride name', () => {
        const { filled, step } = use('get_waits');
        expect(filled).toContain('Space Mountain (45 min)');
        expect(filled).toContain('Space Mountain (24-hour high 60 min)');
        expect(filled).toContain('(closed)');
        expect(step?.detail).toBe('Checked every wait at 2:00 pm');
    });

    it('looks up an earlier time, and calls a later one a forecast', () => {
        expect(use('get_waits', { time: '10:00' }).filled).toContain(
            'Space Mountain (60 min at 10:00 am)',
        );
        const later = use('get_waits', { time: '15:00' });
        expect(later.filled).toContain('Space Mountain (forecast: about 50 min at 3:00 pm)');
        expect(later.step?.detail).toBe('Checked the forecast for 3:00 pm');
    });

    it('uses the moment on the visitor timeline only when asked to', () => {
        const viewing = NOW - 3 * HOUR;
        expect(use('get_waits', {}, viewing).step?.detail).toContain('2:00 pm');
        expect(use('get_waits', { time: 'viewing' }, viewing).step?.detail).toContain('11:00 am');
    });

    it('refuses a time outside the data', () => {
        const result = use('get_waits', { time: '10:00', day: 'tomorrow' });
        expect(result.failed).toBe(true);
        expect(use('get_waits', { time: '13:00', day: 'yesterday' }).failed).toBe(true);
    });

    it('measures how long rides were down', () => {
        expect(use('get_breakdowns').filled).toMatch(/Pooh \(down 1 hr today\)/);
        expect(use('get_ride_history', { ride: 'pooh' }).filled).toMatch(/down 1 hr from/);
    });

    it('names the busiest and quietest hours of the forecast', () => {
        const { filled } = use('get_forecast');
        expect(filled).toMatch(/busiest.*4:00 pm \(forecast average: about 70 min\)/);
        expect(filled).toMatch(/quietest.*3:00 pm \(forecast average: about 50 min\)/);
    });

    it('sends the page what to show', () => {
        expect(use('fly_to', { ride: 'space mountain' }).scene).toEqual({
            kind: 'fly',
            ride: space,
        });
        expect(use('set_time', { time: '11:00' }).scene).toEqual({
            kind: 'time',
            at: NOW - 3 * HOUR,
        });
        const route = use('draw_route', { rides: ['Space Mountain', 'Winnie the Pooh'] });
        expect(route.scene).toEqual({ kind: 'route', rides: [space, pooh] });
        expect(route.filled).toContain('1 hr 5 min in total');
    });

    it('answers a wrong ride, bad input or an unknown tool without throwing', () => {
        expect(use('fly_to', { ride: 'Big Dipper' }).failed).toBe(true);
        expect(use('fly_to', { ride: 7 }).failed).toBe(true);
        expect(use('rm', {}).failed).toBe(true);
    });

    it('says nothing is known when the data is two hours old', () => {
        const references = createReferences();
        const old = { snapshot, now: NOW + 3 * HOUR, viewingAt: NOW, references };
        expect(runTool('get_waits', {}, old).content).not.toMatch(/"wait":\d/);
    });

    it('describes each tool to Claude', () => {
        expect(TOOLS.map(({ name }) => name)).toHaveLength(8);
    });
});

describe('figures from another time', () => {
    const using = (name: string, input: unknown, over: Partial<ToolContext>) => {
        const references = createReferences();
        const context = { snapshot, now: NOW, viewingAt: NOW, references, ...over };
        const { content, step, failed } = runTool(name, input, context);
        return { text: fillEach(content, references), step, failed };
    };

    it('say when they are from', () => {
        const past = using('get_waits', { time: '20:00', day: 'yesterday' }, {});
        expect(past.text).toContain('Space Mountain (60 min at 8:00 pm yesterday)');
        const history = using('get_ride_history', { ride: 'Space Mountain' }, {}).text;
        expect(history).toContain('(60 min at 3:00 pm yesterday)');
        expect(history).toContain('(60 min at 1:00 pm)');
    });

    it('keep yesterday apart from today when adding up breakdowns', () => {
        const yesterday = Array.from({ length: SAMPLES }, (_, i) => (i < 24 ? DOWN : 20));
        const mixed = makeSnapshot({
            rides: [
                { id: space, series: yesterday },
                { id: pooh, series: broken },
            ],
        });
        const { text } = using('get_breakdowns', {}, { snapshot: mixed });
        const [today, before] = text.split('before_today');
        expect(today).toContain('(down 1 hr today)');
        expect(today).not.toContain('Space Mountain');
        expect(before).toContain('Space Mountain (down 2 hr yesterday)');
    });

    it('share out a breakdown that runs past the start of the park day', () => {
        const overnight = Array.from({ length: SAMPLES }, (_, i) =>
            i >= 165 && i < 171 ? DOWN : 20,
        );
        const night = makeSnapshot({ rides: [{ id: pooh, series: overnight }] });
        const { text } = using('get_breakdowns', {}, { snapshot: night });
        expect(text).toContain('(down 15 min today)');
        expect(text).toContain('(down 15 min yesterday)');
    });

    it('show the age of readings that have stopped arriving', () => {
        const late = using('get_waits', {}, { now: NOW + 110 * 60_000 });
        expect(late.text).toContain('Space Mountain (45 min at 2:00 pm)');
        expect(late.step?.detail).toBe('Checked every wait at 2:00 pm');
        const old = { now: NOW + 5 * HOUR };
        expect(using('get_waits', {}, old).text).not.toContain('high');
        expect(using('get_breakdowns', {}, old).failed).toBe(true);
    });

    it('count a breakdown that runs into a gap in the readings', () => {
        const gap = Array.from({ length: SAMPLES }, (_, i) =>
            i === 288 ? -4 : i > 249 ? DOWN : 20,
        );
        const cut = makeSnapshot({ rides: [{ id: pooh, series: gap }] });
        expect(using('get_breakdowns', {}, { snapshot: cut }).text).toMatch(
            /down at least 3 hr 10 min/,
        );
    });

    it('never count unobserved time as part of a breakdown', () => {
        const unseen = Array.from({ length: SAMPLES }, (_, i) =>
            i === 200 ? DOWN : i > 200 && i < 213 ? -4 : 20,
        );
        const cut = makeSnapshot({ rides: [{ id: pooh, series: unseen }] });
        expect(using('get_breakdowns', {}, { snapshot: cut }).text).toContain(
            '(down at least 5 min today)',
        );
        const { text } = using('get_ride_history', { ride: 'Winnie the Pooh' }, { snapshot: cut });
        expect(text).toContain('down at least 5 min from');
    });

    it('leave out shows from before yesterday, which would be called yesterday', () => {
        const at = (hours: number) => ({
            name: `Show ${hours}`,
            park: 'dl' as const,
            at: NOW - hours * HOUR,
            kind: 'show' as const,
        });
        const shows = makeSnapshot({ shows: [at(47), at(20)] });
        const { text } = using('get_showtimes', {}, { snapshot: shows });
        expect(text).toContain('Show 20');
        expect(text).not.toContain('Show 47');
    });
});
