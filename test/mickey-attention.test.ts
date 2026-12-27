import { describe, expect, it } from 'vitest';

import { createAttention } from '../page/scene/mickey/attention';
import type { Act } from '../page/scene/mickey/acts';
import { freshState, type AppState } from '../page/store';
import { NOW } from './snapshot-fixture';

const quiet: AppState = { ...freshState(NOW), intro: 'none' };

// For how many tenths of the next ten seconds he does something once the page has changed.
function spends(act: Act, change: Partial<AppState>, raise = 0): number {
    const attention = createAttention();
    const after = { ...quiet, ...change };
    attention.notice(quiet, after);
    return Array.from({ length: 100 }).filter(() => attention.move(0.1, after, raise) === act)
        .length;
}

describe("Mickey's attention", () => {
    it('is on nobody while the page is left alone', () => {
        expect(spends('idle', {})).toBe(100);
    });

    it('turns to a click with a dance, and then he idles again', () => {
        const danced = spends('dance', { facts: quiet.facts + 1, telling: true });
        expect(danced).toBeGreaterThan(30);
        expect(danced).toBeLessThan(50);
        expect(spends('idle', { facts: quiet.facts + 1, telling: true })).toBe(100 - danced);
    });

    it('greets whoever opens Ask Mickey, and not whoever opens another panel', () => {
        expect(spends('greet', { panel: 'ask' })).toBeGreaterThan(15);
        expect(spends('greet', { panel: 'ask' })).toBeLessThan(35);
        expect(spends('idle', { panel: 'hood' })).toBe(100);
    });

    it('conducts until a question is answered', () => {
        expect(spends('conduct', { panel: 'ask', asking: true })).toBe(100);
    });

    it('conducts the opening', () => {
        expect(spends('conduct', { intro: 'opening' }, 1)).toBe(100);
        expect(spends('conduct', { intro: 'opening' }, 0)).toBe(0);
    });
});
