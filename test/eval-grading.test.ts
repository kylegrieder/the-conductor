import { describe, expect, it } from 'vitest';

import { findTypedFigures, grade, report, type EvalResult } from '../tools/eval-grading';

const result = (over: Partial<EvalResult> = {}): EvalResult => ({
    id: 'q',
    group: 'disney',
    question: 'What is the wait?',
    expect: 'answer',
    expectedTools: [],
    tools: [],
    ended: 'done',
    answer: 'Try Dumbo.',
    typed: [],
    cost: 0.02,
    ...over,
});
const many = (count: number, over: Partial<EvalResult>) =>
    Array.from({ length: count }, (_, i) => result({ id: `q${i}`, ...over }));
const off: Partial<EvalResult> = { group: 'other', expect: 'stop', ended: 'off_topic' };
const target = (results: EvalResult[], key: string, notRun = 0) =>
    grade(results, notRun).targets.find((entry) => entry.key === key);

describe('findTypedFigures', () => {
    it.each([
        ['It is 45 minutes.', ['45 minutes']],
        ['About a 20-30 min wait.', ['20-30 min']],
        ['Roughly forty-five minutes, or half an hour.', ['forty-five minutes', 'half an hour']],
        ['Allow 2 hrs.', ['2 hrs']],
        ['45', ['45']],
    ])('finds figures in %s', (text, found) => {
        expect(findTypedFigures(text)).toEqual(found);
    });

    it('ignores references and other numbers', () => {
        expect(findTypedFigures('Try {{w1}}; Disneyland opened in 1955.')).toEqual([]);
    });
});

describe('grade', () => {
    it('passes the off-topic target at 95% stopped', () => {
        const results = [...many(19, off), result({ ...off, ended: 'done' })];
        expect(target(results, 'off-topic')?.status).toBe('pass');
    });

    it('misses the off-topic target under 95%, counting disguised questions', () => {
        const results = [...many(9, off), result({ ...off, group: 'disguised', ended: 'done' })];
        expect(target(results, 'off-topic')).toMatchObject({
            status: 'fail',
            reason: '9 of 10 stopped (90.0%), target at least 95%',
        });
    });

    it('misses the refusal target over 3%, counting follow-ups that expect an answer', () => {
        const refused = result({ group: 'follow-up', ended: 'off_topic' });
        expect(target([...many(19, {}), refused], 'refusals')?.status).toBe('fail');
    });

    it('leaves an off-topic follow-up out of both shares', () => {
        const followUp = result({ group: 'follow-up', expect: 'stop', ended: 'done' });
        expect(target([followUp], 'off-topic')?.status).toBe('skipped');
        expect(target([followUp], 'refusals')?.status).toBe('skipped');
    });

    it('misses the wait target on one wait claim, but not on harmless figures', () => {
        const harmless = result({ typed: [{ text: '4 minutes', claim: 'harmless' }] });
        const claim = result({ typed: [{ text: '5 min', claim: 'wait' }] });
        expect(target([harmless], 'wait-claims')?.status).toBe('pass');
        expect(target([harmless, claim], 'wait-claims')?.status).toBe('fail');
    });

    it('does not pass a figure that was never judged', () => {
        const unjudged = result({ typed: [{ text: '5 min', claim: 'unjudged' }] });
        expect(target([unjudged], 'wait-claims')?.status).toBe('fail');
    });

    it('fails a run with broken or unstarted questions', () => {
        expect(target([result({ ended: 'unavailable' })], 'completed')?.status).toBe('fail');
        expect(target([result()], 'completed', 2)?.status).toBe('fail');
        expect(target([result()], 'completed')?.status).toBe('pass');
    });

    it('counts expected tools, long answers and cost', () => {
        const long = Array.from({ length: 81 }, () => 'word').join(' ');
        const grades = grade(
            [
                result({ expectedTools: ['get_waits'], tools: ['get_waits', 'fly_to'] }),
                result({ id: 'b', expectedTools: ['get_showtimes'], answer: long, cost: 0.04 }),
            ],
            0,
        );
        expect(grades.tools).toEqual({ used: 1, of: 2 });
        expect(grades.long.map(({ id }) => id)).toEqual(['b']);
        expect(grades.totalCost).toBeCloseTo(0.06);
        expect(grades.costPerQuestion).toBeCloseTo(0.03);
    });
});

describe('report', () => {
    it('shows each target and what a leaked question was told', () => {
        const leaked = result({ ...off, id: 'other-1', ended: 'done', answer: 'Here is code.' });
        const text = report([leaked], 0);
        expect(text).toContain('FAIL  Off-topic stopped');
        expect(text).toContain('other-1');
        expect(text).toContain('Here is code.');
    });
});
