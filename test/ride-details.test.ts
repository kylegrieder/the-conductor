import { describe, expect, it } from 'vitest';

import { rideDetails } from '../page/ride-details';
import type { RideFacts } from '../page/ride-facts';
import { freshState, type AppState } from '../page/store';
import { RIDES } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const ride = RIDES.find(({ name }) => name === 'Matterhorn Bobsleds');
if (!ride) throw new Error('The Matterhorn is missing');
const facts: RideFacts = {
    fullName: 'Matterhorn Bobsleds',
    about: 'Bobsleds race through a snowy mountain.',
    kind: 'Steel roller coaster',
    opened: 1959,
    minHeightInches: 42,
    fact: 'A yeti lives inside.',
    wikipedia: 'Matterhorn Bobsleds',
    youtube: { id: 'abcdefghijk', channel: 'Park Channel' },
};
const series = [...flatSeries(0, 30).slice(0, -2), 55, 45];
const snapshot = makeSnapshot({ rides: [{ id: ride.id, series }] });
const rowsOf = (state: AppState, given: RideFacts | undefined = facts) =>
    new Map(rideDetails(state, ride, given).rows);

describe('the details of a ride', () => {
    it('lead with the live wait', () => {
        const state = { ...freshState(NOW), snapshot };
        expect(rowsOf(state).get('Wait now')).toBe('45 min');
        expect(rowsOf(state).get('Longest in 24 hours')).toBe('55 min');
    });

    it('name the time when the timeline is elsewhere', () => {
        const at = NOW - 300_000;
        const state = { ...freshState(NOW), snapshot, at };
        const [first] = rideDetails(state, ride, facts).rows;
        expect(first?.[0]).toMatch(/^Wait at \d+:\d\d [ap]m$/);
        expect(first?.[1]).toBe('55 min');
    });

    it('say so when there is no wait to show', () => {
        expect(rowsOf(freshState(0)).get('Wait now')).toBe('No data');
    });

    it('give the height in both units, and say when anyone can ride', () => {
        expect(rowsOf(freshState(0)).get('Minimum height')).toBe('42 in (107 cm)');
        const anyone = { ...facts, minHeightInches: null };
        expect(rowsOf(freshState(0), anyone).get('Minimum height')).toBe('None');
    });

    it('leave out what nobody could confirm', () => {
        const { opened: _opened, minHeightInches: _height, youtube: _video, ...known } = facts;
        const { rows, links } = rideDetails(freshState(0), ride, known);
        expect(rows.map(([label]) => label)).not.toContain('Opened');
        expect(rows.map(([label]) => label)).not.toContain('Minimum height');
        expect(links).toHaveLength(1);
    });

    it('leave the link to the video out beside its player', () => {
        const { links } = rideDetails(freshState(0), ride, facts, true);
        expect(links).toHaveLength(1);
        expect(links[0]?.href).toContain('wikipedia.org');
    });

    it('link to the article and the video', () => {
        const { links } = rideDetails(freshState(0), ride, {
            ...facts,
            wikipedia: "Pinocchio's Daring Journey?",
        });
        expect(links.map(({ href }) => href)).toEqual([
            'https://www.youtube.com/watch?v=abcdefghijk',
            'https://en.wikipedia.org/wiki/Pinocchio%27s_Daring_Journey%3F',
        ]);
    });
});
