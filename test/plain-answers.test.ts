import { describe, expect, it } from 'vitest';

import { plainAnswer } from '../page/plain-answers';
import { CLOSED, DOWN, SAMPLES, STEP_MS } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const ride = (i: number) => RIDES[i] ?? { id: '', name: '', park: 'dl', land: '' };
const series = (i: number, last: number, rest = last) => ({
    id: ride(i).id,
    series: flatSeries(last, rest),
});
const HOUR = 3_600_000;

// Down for the given number of samples, ending the given number of samples ago.
function brokenFor(i: number, samples: number, ago = 0) {
    const values = flatSeries(10);
    values.fill(DOWN, SAMPLES - ago - samples, SAMPLES - ago);
    return { id: ride(i).id, series: values };
}

describe('every plain answer', () => {
    it('admits to having no data, or only old data', () => {
        const old = makeSnapshot({ rides: [series(0, 5)] });
        for (const which of ['ride', 'quiet', 'broken'] as const) {
            expect(plainAnswer(which, undefined, NOW)).toMatch(/don't have any park data/);
            expect(plainAnswer(which, old, NOW + 3 * HOUR)).toMatch(/more than two hours old/);
        }
    });
});

describe('what to ride', () => {
    it('names the three shortest waits among open rides', () => {
        const rides = [
            series(0, 40),
            series(1, 0),
            series(2, CLOSED),
            series(3, 15),
            series(4, 10),
        ];
        expect(plainAnswer('ride', makeSnapshot({ rides }), NOW)).toBe(
            `The shortest waits right now: ${ride(1).name} (walk on), ${ride(4).name} (10 min) ` +
                `and ${ride(3).name} (15 min).`,
        );
    });

    it('says when the parks are closed, or nothing reports a wait', () => {
        const shut = makeSnapshot({ rides: [series(0, CLOSED), series(1, CLOSED)] });
        expect(plainAnswer('ride', shut, NOW)).toMatch(/parks look closed/);
        const down = makeSnapshot({ rides: [series(0, DOWN)] });
        expect(plainAnswer('ride', down, NOW)).toMatch(/No ride is posting a wait/);
    });
});

describe('when it will be quietest', () => {
    const points = (first: number, second: number) => [
        { at: NOW - HOUR, wait: 1 },
        { at: NOW + HOUR, wait: first },
        { at: NOW + 2 * HOUR, wait: second },
    ];

    it('averages the forecast for each hour left today, and calls it a forecast', () => {
        const snapshot = makeSnapshot({
            forecast: [
                { id: ride(0).id, points: points(10, 30) },
                { id: ride(1).id, points: points(50, 10) },
            ],
        });
        expect(plainAnswer('quiet', snapshot, NOW)).toBe(
            'The forecast is quietest around 4:00 pm, when waits average about 20 min. ' +
                'That is a forecast, not a promise.',
        );
    });

    it('says when there is no forecast', () => {
        expect(plainAnswer('quiet', makeSnapshot(), NOW)).toMatch(/no forecast/);
    });
});

describe('what broke down', () => {
    it('counts the rides that went down and names the three down longest', () => {
        const rides = [
            brokenFor(0, 2),
            brokenFor(1, 15, 20),
            brokenFor(2, 1),
            brokenFor(3, 6),
            series(4, 10),
        ];
        expect(plainAnswer('broken', makeSnapshot({ rides }), NOW)).toBe(
            `4 rides have gone down today. Down longest: ${ride(1).name} (1 hr 15 min), ` +
                `${ride(3).name} (30 min) and ${ride(0).name} (10 min).`,
        );
    });

    it('leaves out yesterday, which ended at 4 am', () => {
        // Ten and a half hours back from 2 pm is 3:30 am, still the night before.
        const rides = [brokenFor(0, 3, (10.5 * HOUR) / STEP_MS)];
        expect(plainAnswer('broken', makeSnapshot({ rides }), NOW)).toBe(
            'No ride has gone down so far today.',
        );
        const one = makeSnapshot({ rides: [brokenFor(0, 4)] });
        expect(plainAnswer('broken', one, NOW)).toBe(
            `1 ride has gone down today: ${ride(0).name} (20 min).`,
        );
    });
});
