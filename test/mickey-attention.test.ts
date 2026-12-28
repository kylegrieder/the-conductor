import { describe, expect, it } from 'vitest';

import { createAttention } from '../page/scene/mickey/attention';
import { freshState, type AppState } from '../page/store';
import { NOW } from './snapshot-fixture';

const quiet: AppState = { ...freshState(NOW), intro: 'none' };

// For how many of the next ten seconds he performs once the page has changed.
function performs(change: Partial<AppState>, raise = 0): number {
    const attention = createAttention();
    const after = { ...quiet, ...change };
    attention.notice(quiet, after);
    return Array.from({ length: 100 }).filter(() => attention.move(0.1, after, raise).performing)
        .length;
}

describe("Mickey's attention", () => {
    it('is on nobody while the page is left alone', () => {
        expect(performs({})).toBe(0);
    });

    it('turns to a click for a while', () => {
        const danced = performs({ facts: quiet.facts + 1, telling: true });
        expect(danced).toBeGreaterThan(30);
        expect(danced).toBeLessThan(50);
    });

    it('turns to Ask Mickey for a moment when it opens, and not to other panels', () => {
        expect(performs({ panel: 'ask' })).toBeGreaterThan(10);
        expect(performs({ panel: 'ask' })).toBeLessThan(30);
        expect(performs({ panel: 'hood' })).toBe(0);
    });

    it('stays on a question until it is answered', () => {
        expect(performs({ panel: 'ask', asking: true })).toBe(100);
    });

    it('is on the orchestra while he conducts the opening', () => {
        expect(performs({ intro: 'opening' }, 1)).toBe(100);
        expect(performs({ intro: 'opening' }, 0)).toBe(0);
    });
});
