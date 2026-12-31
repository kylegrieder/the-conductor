import { describe, expect, it } from 'vitest';

import { fastForward } from '../page/fast-forward';
import { SHOW_SPEED } from '../page/shows';
import { freshState } from '../page/store';
import { advance } from '../page/timeline';
import { createUniforms } from '../page/scene/materials';
import { createCrowdMaterial } from '../page/scene/crowd';
import { makeSnapshot, NOW } from './snapshot-fixture';

describe('how fast everything in the park moves', () => {
    it('is as in life until the clock is played', () => {
        expect(fastForward(undefined)).toBe(1);
    });

    it('keeps exact time with the clock while a show plays', () => {
        const at = NOW - 3_600_000;
        const show = {
            park: 'dl',
            kind: 'parade',
            name: 'A Christmas Fantasy Parade',
            at,
        } as const;
        const state = { ...freshState(NOW), snapshot: makeSnapshot(), watching: show };
        const played = advance({ ...state, at: show.at, playing: 'show' }, 1).at ?? 0;
        expect(fastForward('show')).toBe(SHOW_SPEED);
        expect((played - show.at) / 1000).toBe(fastForward('show'));
    });

    it.each(['day', 'rest'] as const)('is as fast as eyes can follow through the %s', (playing) => {
        expect(fastForward(playing)).toBe(SHOW_SPEED);
    });

    it('stays as in life for somebody aboard a ride', () => {
        expect(fastForward('day', true)).toBe(1);
    });

    it('moves the guests by the same clock as the rides, apart from the one for lights', () => {
        const uniforms = createUniforms();
        const { time } = createCrowdMaterial(uniforms).uniforms;
        expect(time).toBe(uniforms.moving);
        expect(uniforms.moving).not.toBe(uniforms.time);
    });
});
