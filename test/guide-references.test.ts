import { describe, expect, it } from 'vitest';

import { createReferences, UnknownReference } from '../functions/src/guide/references';

function filled(chunks: readonly string[]) {
    const references = createReferences();
    references.add('Space Mountain (45 min)', 'Space Mountain');
    const filler = references.filler();
    const parts = chunks.map((chunk) => filler.push(chunk));
    return { text: parts.join('') + filler.end(), kept: filler.kept(), parts };
}

describe('references', () => {
    it('puts the real figure in place of a reference', () => {
        expect(filled(['Ride {{w1}} next.']).text).toBe('Ride Space Mountain (45 min) next.');
    });

    it('works wherever the stream is cut', () => {
        expect(filled([...'Ride {{w1}} next.']).text).toBe('Ride Space Mountain (45 min) next.');
    });

    it('never shows a visitor half a reference', () => {
        expect(filled(['Ride {{w', '1}}!']).parts).toEqual(['Ride ', 'Space Mountain (45 min)!']);
    });

    it('keeps the answer without its figures for the next question', () => {
        expect(filled(['Ride {{w1}} next.']).kept).toBe('Ride Space Mountain next.');
    });

    it('leaves ordinary brackets alone', () => {
        expect(filled(['a { b } c {']).text).toBe('a { b } c {');
    });

    it('stops at a reference no tool gave', () => {
        expect(() => filled(['Ride {{w9}}'])).toThrow(UnknownReference);
        expect(() => filled(['Ride {{w1'])).toThrow(UnknownReference);
        expect(() => filled(['Ride {{something very long indeed'])).toThrow(UnknownReference);
    });
});
