import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createReveal } from '../page/reveal';

const ANSWER = `${'Start with Dumbo and then walk over to the castle. '.repeat(6)}Enjoy!`;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setup(calm = false) {
    const words: { word: string; at: number }[] = [];
    const began = Date.now();
    const reveal = createReveal((word) => words.push({ word, at: Date.now() - began }), calm);
    return { words, reveal, text: () => words.map(({ word }) => word).join('') };
}

describe('revealing an answer', () => {
    it('spreads bursts out into a steady run of whole words', async () => {
        const { reveal, words, text } = setup();
        for (const start of [0, 100, 200]) {
            reveal.push(ANSWER.slice(start, start === 200 ? undefined : start + 100));
            await vi.advanceTimersByTimeAsync(400);
        }
        const finished = reveal.finish();
        await vi.advanceTimersByTimeAsync(10_000);
        await finished;
        expect(text()).toBe(ANSWER);
        expect(words.every(({ word }) => word.trim().split(/\s+/).length === 1)).toBe(true);
        const gaps = words.slice(1).map(({ at }, i) => at - (words[i]?.at ?? 0));
        expect(Math.max(...gaps)).toBeLessThan(250);
    });

    it('does not keep a visitor waiting long after a big burst', async () => {
        const { reveal, words } = setup();
        reveal.push(ANSWER);
        void reveal.finish();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(words.at(-1)?.at).toBeLessThan(4500);
        expect(words.at(-1)?.at).toBeGreaterThan(1500);
    });

    it('holds a half-written word until the rest arrives', async () => {
        const { reveal, text } = setup();
        reveal.push('Space Moun');
        await vi.advanceTimersByTimeAsync(2000);
        expect(text()).toBe('Space ');
        reveal.push('tain ');
        await vi.advanceTimersByTimeAsync(2000);
        expect(text()).toBe('Space Mountain ');
    });

    it('shows everything at once when flushed', () => {
        const { reveal, text } = setup();
        reveal.push(ANSWER);
        reveal.flush();
        expect(text()).toBe(ANSWER);
    });

    it('shows text as it arrives for anyone who prefers less motion', () => {
        const { reveal, text } = setup(true);
        reveal.push('Space Moun');
        expect(text()).toBe('Space Moun');
    });

    it('says when it has caught up, unless more arrives first', async () => {
        const { reveal, words } = setup();
        const rested: number[] = [];
        reveal.push('Let me check. ');
        reveal.rest(() => rested.push(words.length));
        expect(rested).toEqual([]);
        await vi.advanceTimersByTimeAsync(1000);
        expect(rested).toEqual([3]);
        reveal.rest(() => rested.push(words.length));
        expect(rested).toEqual([3, 3]);
        reveal.push('Dumbo is ');
        reveal.rest(() => rested.push(words.length));
        reveal.push('quiet. ');
        await vi.advanceTimersByTimeAsync(1000);
        expect(rested).toEqual([3, 3]);
    });

    it('keeps its pace after the computer has been busy', async () => {
        const { reveal, words } = setup();
        reveal.push('One ');
        vi.setSystemTime(Date.now() + 60_000);
        await vi.advanceTimersByTimeAsync(60);
        reveal.push(ANSWER);
        await vi.advanceTimersByTimeAsync(300);
        expect(words.length).toBeLessThan(10);
    });

    it('can be flushed while it is finishing', async () => {
        const { reveal, text } = setup();
        reveal.push(ANSWER);
        const finished = reveal.finish();
        reveal.flush();
        await finished;
        expect(text()).toBe(ANSWER);
    });

    it('finishes straight away when there is nothing to say', async () => {
        await expect(setup().reveal.finish()).resolves.toBeUndefined();
    });
});
