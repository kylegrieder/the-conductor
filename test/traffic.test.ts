import { describe, expect, it } from 'vitest';

import { parseTraffic } from '../functions/src/feed/traffic';
import { FeedError } from '../functions/src/feed/types';
import { NOT_OBSERVED } from '../shared/contract';
import { parkNow } from '../shared/park-now';
import { trafficAt, trafficNote } from '../shared/traffic';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;

function segment({
    from = 'LINCOLN',
    to = '55 FWY',
    route = 'I-5',
    seconds = '546',
    at = NOW,
    marker = '38.48',
}) {
    return {
        tt: {
            location: {
                travelFlowDirection: 'South',
                begin: { beginLocationName: from, beginRoute: route, beginPostmile: marker },
                end: { endLocationName: to, endRoute: route, endPostmile: '29.38' },
            },
            traveltime: {
                calculatedTraveltime: seconds,
                traveltimeTimestamp: { traveltimeEpoch: String(at / 1000) },
            },
        },
    };
}
const feed = (...data: unknown[]) => ({ data });

describe('parseTraffic', () => {
    it('works out the speed past the resort from the distance and the time', () => {
        const others = [segment({ from: '17TH', seconds: '100' }), segment({ to: '405 FWY' })];
        expect(parseTraffic(feed(...others, segment({})), NOW)).toBe(60);
    });

    it('survives a broken entry for another road', () => {
        expect(parseTraffic(feed({ tt: null }, segment({})), NOW)).toBe(60);
    });

    it.each([
        ['no reading', { seconds: '-1' }],
        ['an impossible speed', { seconds: '60' }],
        ['an old reading', { at: NOW - HOUR }],
        ['a reading from the future', { at: NOW + HOUR }],
        ['a blank time', { seconds: '' }],
        ['a blank mile marker', { marker: '' }],
        ['a missing road', { from: 'KATELLA' }],
    ])('refuses %s', (_, over) => {
        expect(() => parseTraffic(feed(segment(over)), NOW)).toThrow(FeedError);
    });

    it('refuses a payload it does not know', () => {
        expect(() => parseTraffic({ nope: 1 }, NOW)).toThrow(FeedError);
    });
});

describe('trafficAt', () => {
    const night = NOW - 11 * HOUR;

    it('puts more cars out by day than at 3 am', () => {
        expect(trafficAt(NOW).level).toBeGreaterThan(4 * trafficAt(night).level);
    });

    it('packs more cars, moving slower, onto a jammed road', () => {
        const [clear, jammed] = [trafficAt(NOW, 60), trafficAt(NOW, 20)];
        expect(jammed.pace).toBeLessThan(clear.pace / 2);
        expect(jammed.level).toBeGreaterThan(clear.level);
        expect(jammed.level).toBeLessThanOrEqual(1);
    });

    it('never stops the cars dead or rushes them', () => {
        expect(trafficAt(NOW, 0).pace).toBeGreaterThan(0);
        expect(trafficAt(NOW, 90).pace).toBe(1);
    });

    it('changes smoothly from one day to the next', () => {
        const saturday = Date.parse('2026-07-18T07:00:00Z');
        const [before, after] = [trafficAt(saturday - 60_000), trafficAt(saturday + 60_000)];
        expect(Math.abs(before.level - after.level)).toBeLessThan(0.01);
    });

    it('follows a weekend morning, which starts later than a weekday', () => {
        const wednesday = Date.parse('2026-07-15T14:00:00Z');
        const sunday = Date.parse('2026-07-19T14:00:00Z');
        expect(trafficAt(sunday).level).toBeLessThan(trafficAt(wednesday).level);
    });
});

describe('the traffic shown', () => {
    const snapshot = makeSnapshot({ traffic: flatSeries(30, 55) });

    it('is the speed measured at that time', () => {
        expect(parkNow(snapshot, NOW).traffic.mph).toBe(30);
        expect(parkNow(snapshot, NOW, NOW - HOUR).traffic.mph).toBe(55);
    });

    it('is typical once the last reading is too old to call current', () => {
        const later = NOW + HOUR;
        expect(parkNow(snapshot, later).traffic.mph).toBeUndefined();
        expect(parkNow(snapshot, NOW + 10 * 60_000).traffic.mph).toBe(30);
    });

    it('is typical when nothing was measured', () => {
        const gap = makeSnapshot({ traffic: flatSeries(NOT_OBSERVED) });
        expect(parkNow(gap, NOW).traffic.mph).toBeUndefined();
        expect(parkNow(makeSnapshot(), NOW).traffic.mph).toBeUndefined();
        expect(parkNow(snapshot, NOW, NOW + HOUR).traffic.mph).toBeUndefined();
        expect(parkNow(undefined, NOW).traffic.level).toBeGreaterThan(0);
    });

    it('says what was measured and what was not', () => {
        expect(trafficNote(trafficAt(NOW, 57))).toBe(
            'Cars keep pace with the I-5, 57 mph by Caltrans.',
        );
        expect(trafficNote(trafficAt(NOW, 57), true)).toBe(
            'Cars kept pace with the I-5, 57 mph by Caltrans.',
        );
        expect(trafficNote(trafficAt(NOW))).toBe('Car speeds are typical, not live.');
    });
});
