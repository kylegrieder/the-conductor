import { describe, expect, it } from 'vitest';

import { createCrowdMaterial } from '../page/scene/crowd';
import { createUniforms } from '../page/scene/materials';
import { createMotion, daySeconds, freePace, isDazzling } from '../page/scene/motion';
import { freshState, type AppState } from '../page/store';

const HOUR = 3_600_000;
// Two in the afternoon in Anaheim, in winter.
const TWO = Date.UTC(2026, 1, 25, 22);
const state = (change: Partial<AppState> = {}): AppState => ({ ...freshState(TWO), ...change });

describe('the clock that everything moves by', () => {
    it('counts the seconds since four in the morning in Anaheim', () => {
        expect(daySeconds(TWO)).toBe(10 * 3600);
        expect(daySeconds(TWO + 12_500)).toBe(10 * 3600 + 12.5);
        expect(daySeconds(TWO - 10 * HOUR)).toBe(0);
        expect(daySeconds(TWO - 10 * HOUR - 1000)).toBe(24 * 3600 - 1);
    });

    it('puts everything back in the same place at the same moment', () => {
        const motion = createMotion();
        const first = motion.move(state({ at: TWO - HOUR }), TWO - HOUR, 0.02);
        motion.move(state({ at: TWO }), TWO, 0.02);
        expect(motion.move(state({ at: TWO - HOUR }), TWO - HOUR, 0.02)).toBe(first);
    });

    it.each([12, 60] as const)('keeps to the map at %i times', (replay) => {
        const motion = createMotion();
        const playing = state({ playing: 'day', replay, at: TWO });
        const before = motion.move(playing, TWO, 0.02);
        expect(motion.move(playing, TWO + replay * 1000, 1)).toBeCloseTo(before + replay);
    });

    it('goes faster still through a whole day, but only as fast as eyes can follow', () => {
        const motion = createMotion();
        const playing = state({ playing: 'day', replay: 'day', at: TWO });
        const before = motion.move(playing, TWO, 0);
        expect(motion.move(playing, TWO + HOUR, 1)).toBeCloseTo(before + 80);
        expect(daySeconds(TWO + HOUR)).toBe(motion.move(state({ at: TWO + HOUR }), TWO + HOUR, 1));
    });

    it('never hurries anybody who is aboard a ride', () => {
        expect(freePace(state({ playing: 'day', riding: 'railroad', bare: true }))).toBe(1);
        expect(freePace(state({ riding: 'railroad', bare: true }))).toBe(1);
        expect(freePace(state())).toBeUndefined();
    });

    it('goes back to the clock once the visitor has got off, however that was', () => {
        // Escape only brings the controls back, and leaves the ride chosen.
        const left = state({ riding: 'railroad', bare: false });
        expect(freePace(left)).toBeUndefined();
        expect(freePace({ ...left, playing: 'day', replay: 60 })).toBeUndefined();
    });

    it('knows the speeds at which a lit door would flash', () => {
        expect(isDazzling(state({ playing: 'day', replay: 60 }))).toBe(true);
        expect(isDazzling(state({ playing: 'day', replay: 'day' }))).toBe(true);
        expect(isDazzling(state({ playing: 'day', replay: 12 }))).toBe(false);
        expect(isDazzling(state({ playing: 'show', replay: 60 }))).toBe(false);
        expect(isDazzling(state({ replay: 60 }))).toBe(false);
    });

    it('moves the guests too, apart from the clock for lights', () => {
        const uniforms = createUniforms();
        const { time } = createCrowdMaterial(uniforms).uniforms;
        expect(time).toBe(uniforms.moving);
        expect(uniforms.moving).not.toBe(uniforms.time);
    });
});

describe('the time that the map shows', () => {
    it('runs on smoothly between the seconds that a chosen moment is given', () => {
        const motion = createMotion();
        const chosen = state({ at: TWO - HOUR });
        expect(motion.read(chosen, 0, false)).toBe(TWO - HOUR);
        expect(motion.read(chosen, 400, false)).toBe(TWO - HOUR + 400);
        const later = { ...chosen, at: TWO - HOUR + 1000 };
        expect(motion.read(later, 580, false)).toBe(TWO - HOUR + 980);
        expect(motion.read({ ...later, at: TWO - 2 * HOUR }, 16, false)).toBe(TWO - 2 * HOUR);
    });

    it('waits with the timeline at the end of the day', () => {
        const motion = createMotion();
        const end = state({ at: TWO });
        motion.read(end, 0, false);
        for (let i = 0; i < 600; i++) motion.read(end, 1000, false);
        expect(motion.read(end, 1000, false) - TWO).toBeLessThan(2000);
    });

    it('stands still for a show that is paused, and where nothing may move', () => {
        const motion = createMotion();
        const show = { park: 'dl', kind: 'parade', name: 'A parade', at: TWO } as const;
        const paused = state({ at: TWO, watching: show });
        motion.read(paused, 0, false);
        expect(motion.read(paused, 900, false)).toBe(TWO);
        motion.read(state({ at: TWO }), 0, true);
        expect(motion.read(state({ at: TWO }), 900, true)).toBe(TWO);
    });
});
