import { describe, expect, it } from 'vitest';

import { reserve, settle, type Books } from '../functions/src/guide/budget';
import { costOf, DOLLAR, LIMITS } from '../functions/src/guide/limits';
import { NOW } from './snapshot-fixture';

const EMPTY: Books = { spending: undefined, visitor: undefined };
const MINUTE = 60_000;

function take(books: Books, id: string, now = NOW): Books {
    const result = reserve(books, id, now);
    if (!result.ok) throw new Error(result.reason);
    return result.books;
}
const refusal = (books: Books, now = NOW) => {
    const result = reserve(books, 'next', now);
    return result.ok ? 'ok' : result.reason;
};
const spent = (day: number, month = day): Books => {
    const { spending } = take(EMPTY, 'x');
    if (!spending) throw new Error('No spending');
    return {
        spending: { ...spending, daySpent: day * DOLLAR, monthSpent: month * DOLLAR, open: {} },
        visitor: undefined,
    };
};

describe('costOf', () => {
    it('prices every kind of token, in millionths of a dollar', () => {
        const usage = {
            input_tokens: 1000,
            cache_creation_input_tokens: 1000,
            cache_read_input_tokens: 1000,
            output_tokens: 1000,
        };
        expect(costOf('claude-opus-5-6', usage)).toBe(4000 + 5000 + 200 + 20_000);
    });

    it('fits the dearest possible question inside its reservation', () => {
        const round = {
            input_tokens: 0,
            cache_creation_input_tokens: LIMITS.inputTokens,
            output_tokens: LIMITS.outputTokens,
        };
        expect(costOf('claude-opus-5-6', round)).toBe(LIMITS.roundMax);
        expect(LIMITS.rounds * LIMITS.roundMax + LIMITS.topicMax).toBeLessThanOrEqual(
            LIMITS.reserved,
        );
    });
});

describe('reserve', () => {
    it('never lets questions in progress add up past the daily cap', () => {
        let books = EMPTY;
        let taken = 0;
        while (reserve({ ...books, visitor: undefined }, `q${taken}`, NOW).ok) {
            books = take({ ...books, visitor: undefined }, `q${taken}`);
            taken += 1;
        }
        expect(taken * LIMITS.reserved).toBeLessThanOrEqual(LIMITS.siteDay);
        expect(refusal({ ...books, visitor: undefined })).toBe('busy');
    });

    it("counts what a visitor's other questions may still cost", () => {
        const nearly = settle(take(EMPTY, 'a'), 'a', 0.7 * DOLLAR, NOW);
        expect(refusal(nearly)).toBe('ok');
        expect(refusal(take(nearly, 'b'))).toBe('busy');
    });

    it('tells money spent apart from money only set aside', () => {
        expect(refusal(spent(2.5))).toBe('ok');
        expect(refusal(spent(2.6))).toBe('budget_spent');
        expect(refusal(spent(0, 44.6))).toBe('budget_spent');
    });

    it('starts a new day at midnight in Anaheim, and keeps the month', () => {
        const midnight = Date.parse('2026-07-16T07:00:00Z');
        expect(refusal(spent(3), midnight - 1)).toBe('budget_spent');
        const next = take(spent(3), 'a', midnight);
        expect(next.spending).toMatchObject({ daySpent: 0, monthSpent: 3 * DOLLAR });
    });

    it('starts a new month with nothing spent', () => {
        const august = Date.parse('2026-08-01T07:00:00Z');
        expect(take(spent(3, 45), 'a', august).spending?.monthSpent).toBe(0);
    });

    it('limits a visitor by the ten minutes, by the day and by cost', () => {
        const visitor = (asked: number[], cost = 0): Books => ({
            spending: undefined,
            visitor: { day: '2026-07-15', spent: cost * DOLLAR, asked },
        });
        const recent = Array<number>(12).fill(NOW - MINUTE);
        expect(refusal(visitor(recent))).toBe('visitor_limit');
        expect(refusal(visitor(recent), NOW + 10 * MINUTE)).toBe('ok');
        expect(refusal(visitor(Array<number>(30).fill(NOW - 60 * MINUTE)))).toBe('visitor_limit');
        expect(refusal(visitor([], 0.75))).toBe('visitor_limit');
    });

    it('charges the most a lost question could have cost', () => {
        const later = take(take(EMPTY, 'lost'), 'next', NOW + LIMITS.reservationMs + 1);
        expect(later.spending?.daySpent).toBe(LIMITS.reserved);
        expect(Object.keys(later.spending?.open ?? {})).toEqual(['next']);
    });
});

describe('settle', () => {
    it('replaces what was set aside with what was spent', () => {
        const done = settle(take(EMPTY, 'a'), 'a', 30_000, NOW + 5000);
        expect(done.spending).toMatchObject({ daySpent: 30_000, monthSpent: 30_000, open: {} });
        expect(done.visitor?.spent).toBe(30_000);
    });

    it('does not charge twice when a question is settled again', () => {
        const once = settle(take(EMPTY, 'a'), 'a', 30_000, NOW);
        expect(settle(once, 'a', 30_000, NOW)).toEqual(once);
    });
});
