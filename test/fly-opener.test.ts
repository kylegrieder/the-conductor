import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createOpener } from '../page/fly-opener';

function setUp({ folded = false, held = false } = {}) {
    const opener = createOpener({ show: vi.fn(), isFolded: () => folded, isHeld: () => held });
    return opener;
}

describe('opening the Fly to lists', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('opens at once for a mouse, and closes a moment after it leaves', () => {
        const opener = setUp();
        opener.enter('dl');
        expect(opener.current()).toBe('dl');
        opener.leave();
        expect(opener.current()).toBe('dl');
        vi.advanceTimersByTime(1000);
        expect(opener.current()).toBeUndefined();
    });

    it('keeps its list while the mouse crosses the other button on the way to it', () => {
        const opener = setUp();
        opener.enter('dl');
        opener.leave();
        opener.enter('dca');
        vi.advanceTimersByTime(80);
        opener.leave();
        opener.enter('dl');
        vi.advanceTimersByTime(1000);
        expect(opener.current()).toBe('dl');
    });

    it('opens the Downtown Disney list like a park’s', () => {
        const opener = setUp();
        opener.enter('dca');
        opener.enter('downtown');
        vi.advanceTimersByTime(200);
        expect(opener.current()).toBe('downtown');
    });

    it('changes lists for a mouse that stays on the other button', () => {
        const opener = setUp();
        opener.enter('dl');
        opener.enter('dca');
        vi.advanceTimersByTime(200);
        expect(opener.current()).toBe('dca');
    });

    it('ignores hovering in the folded menu, where a list would push the buttons away', () => {
        const opener = setUp({ folded: true });
        opener.enter('dl');
        expect(opener.current()).toBeUndefined();
        opener.press('dl', true);
        expect(opener.current()).toBe('dl');
        opener.press('dl', true);
        expect(opener.current()).toBeUndefined();
    });

    it('stays open when a hovering mouse presses the arrow, and toggles otherwise', () => {
        const opener = setUp();
        opener.enter('dl');
        opener.press('dl', true);
        expect(opener.current()).toBe('dl');
        opener.press('dl', false);
        expect(opener.current()).toBeUndefined();
    });

    it('stays open for a keyboard inside it when the mouse wanders off', () => {
        const opener = setUp({ held: true });
        opener.press('dl', false);
        opener.enter('dl');
        opener.leave();
        vi.advanceTimersByTime(1000);
        expect(opener.current()).toBe('dl');
    });
});
