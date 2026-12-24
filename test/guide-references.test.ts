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

    it('names a ride once while the answer stays on it', () => {
        const references = createReferences();
        references.add('Dumbo (10 min at 9:00 am)', 'Dumbo');
        references.add('Dumbo (25 min at 1:00 pm)', 'Dumbo');
        references.add('Matterhorn (30 min)', 'Matterhorn');
        const filler = references.filler();
        expect(filler.push('{{w1}} rose to {{w2}}. {{w3}} beats {{w1}}.')).toBe(
            'Dumbo (10 min at 9:00 am) rose to 25 min at 1:00 pm. Matterhorn (30 min) beats Dumbo (10 min at 9:00 am).',
        );
    });

    it.each([
        ['{{w1}} is short, while Matterhorn may suit you later: {{w2}}.', 'later: Dumbo (25 min).'],
        ["{{w1}} is close to it's a small world and {{w2}}.", 'and Dumbo (25 min).'],
        ['Start with {{w1}}. {{w2}} comes later.', '. Dumbo (25 min) comes later.'],
    ])('names the ride again once the answer may have moved on: %s', (text, ending) => {
        const references = createReferences();
        references.add('Dumbo (10 min)', 'Dumbo');
        references.add('Dumbo (25 min)', 'Dumbo');
        const filler = references.filler();
        expect([...text].map((letter) => filler.push(letter)).join('')).toContain(ending);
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
