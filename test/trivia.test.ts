import { describe, expect, it } from 'vitest';

import { createTeller, FACTS } from '../page/trivia';

describe('the facts', () => {
    it('are short enough for a speech bubble, and never repeat', () => {
        expect(FACTS.length).toBeGreaterThan(60);
        expect(FACTS.filter(({ fact }) => fact.length > 190)).toEqual([]);
        expect(new Set(FACTS.map(({ fact }) => fact)).size).toBe(FACTS.length);
    });
});

describe('createTeller', () => {
    it('tells every fact once before it repeats any', () => {
        const tell = createTeller(() => 0.42);
        const told = FACTS.map(() => tell().fact);
        expect(new Set(told).size).toBe(FACTS.length);
    });

    it('never tells the same fact twice running, even as it starts over', () => {
        const tell = createTeller(() => 0.999);
        const told = Array.from({ length: FACTS.length * 3 }, () => tell().fact);
        expect(told.filter((fact, i) => fact === told[i - 1])).toEqual([]);
    });
});
