import { describe, expect, it } from 'vitest';

import { askGuide, type AskDeps } from '../functions/src/guide/ask';
import type { Books } from '../functions/src/guide/budget';
import { LIMITS } from '../functions/src/guide/limits';
import { ModelFailure, type Model, type Round } from '../functions/src/guide/model';
import { memoryRecords } from '../functions/src/guide/records';
import type { GuideEvent } from '../shared/guide';
import { RIDES } from '../shared/rides';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const ride = RIDES.find(({ name }) => name === 'Space Mountain')?.id ?? '';
const snapshot = makeSnapshot({ rides: [{ id: ride, series: flatSeries(45) }] });

const say = (text: string): Round => ({
    content: [{ type: 'text', text, citations: null }],
    stop: 'end_turn',
    cost: 20_000,
});
const use = (name: string, input: unknown = {}): Round => ({
    content: [{ type: 'tool_use', id: `t-${name}`, name, input, caller: { type: 'direct' } }],
    stop: 'tool_use',
    cost: 20_000,
});

function setUp(rounds: (Round | Error)[], over: Partial<Model> = {}) {
    const calls: { final: boolean; messages: unknown }[] = [];
    const topics: { question: string; previous: string | undefined }[] = [];
    const model: Model = {
        async topic(question, previous) {
            topics.push({ question, previous });
            return { disney: !question.includes('homework'), cost: 100 };
        },
        async round({ messages, final }, onText) {
            calls.push({ final, messages: structuredClone(messages) });
            const next = rounds.shift() ?? say('Out of script.');
            if (next instanceof Error) throw next;
            for (const block of next.content) if (block.type === 'text') onText(block.text);
            return next;
        },
        ...over,
    };
    const records = memoryRecords();
    let id = 0;
    const deps: AskDeps = {
        model,
        records,
        snapshot: async () => snapshot,
        rideData: async () => undefined,
        now: () => NOW,
        newId: () => `q${id++}`,
    };
    async function ask(question: string, signal = new AbortController().signal, session = 's1') {
        const events: GuideEvent[] = [];
        const about = { question, viewingAt: NOW, session, visitor: 'v1' };
        const outcome = await askGuide(about, deps, (event) => events.push(event), signal);
        return { events, outcome };
    }
    const books = (): Books => records.peek('v1');
    return { ask, calls, topics, books };
}
const textOf = (events: readonly GuideEvent[]) =>
    events.flatMap((event) => (event.type === 'text' ? [event.delta] : [])).join('');

describe('askGuide', () => {
    it('answers with real figures and settles what it cost', async () => {
        const { ask, books } = setUp([use('get_waits'), say('Try {{w1}}.')]);
        const { events } = await ask('What should I ride?');
        expect(events[0]).toMatchObject({ type: 'step', tool: 'get_waits' });
        expect(textOf(events)).toBe('Try Space Mountain (45 min).');
        expect(events.at(-1)).toEqual({ type: 'done' });
        expect(books().spending).toMatchObject({ daySpent: 40_100, open: {} });
    });

    it('never sends an off-topic question to the main model', async () => {
        const { ask, calls, books } = setUp([]);
        const { events } = await ask('Do my homework');
        expect(events).toEqual([{ type: 'stopped', reason: 'off_topic' }]);
        expect(calls).toHaveLength(0);
        expect(books().spending?.daySpent).toBe(100);
    });

    it('runs no model at all for a visitor over their limit', async () => {
        const { ask, topics } = setUp([]);
        for (let i = 0; i < LIMITS.perWindow; i++) await ask('Do my homework');
        expect((await ask('Hello Mickey')).events).toEqual([
            { type: 'stopped', reason: 'visitor_limit' },
        ]);
        expect(topics).toHaveLength(LIMITS.perWindow);
    });

    it('allows one question at a time for each session', async () => {
        const { ask } = setUp([say('One.'), say('Two.')]);
        const both = await Promise.all([ask('Mickey?'), ask('Goofy?')]);
        const reasons = both.flatMap(({ events }) =>
            events.filter(({ type }) => type === 'stopped'),
        );
        expect(reasons).toEqual([{ type: 'stopped', reason: 'busy' }]);
    });

    it('asks for a final answer in the last round, and never starts another', async () => {
        const again = () => use('get_waits');
        const { ask, calls } = setUp([again(), again(), again(), again(), say('No.')]);
        const { events } = await ask('Mickey?');
        expect(calls.map(({ final }) => final)).toEqual([false, false, false, true]);
        expect(events.at(-1)).toEqual({ type: 'stopped', reason: 'unavailable' });
    });

    it('stops at a figure that no tool gave', async () => {
        const { ask } = setUp([say('Try {{w7}}.')]);
        const { events } = await ask('Mickey?');
        expect(textOf(events)).toBe('');
        expect(events.at(-1)).toEqual({ type: 'stopped', reason: 'unavailable' });
    });

    it('charges a round that broke off at its most, and frees the rest', async () => {
        const { ask, books } = setUp([use('get_waits'), new ModelFailure(LIMITS.roundMax)]);
        const { events } = await ask('Mickey?');
        expect(events.at(-1)).toEqual({ type: 'stopped', reason: 'unavailable' });
        expect(books().spending).toMatchObject({
            daySpent: 100 + 20_000 + LIMITS.roundMax,
            open: {},
        });
    });

    it('starts nothing more once the visitor has left', async () => {
        const leaving = new AbortController();
        const { ask, calls } = setUp([], {
            async topic() {
                leaving.abort();
                return { disney: true, cost: 100 };
            },
        });
        const { events } = await ask('Mickey?', leaving.signal);
        expect(calls).toHaveLength(0);
        expect(events).toEqual([]);
    });

    it('remembers earlier answers without their figures', async () => {
        const { ask, calls, topics } = setUp([use('get_waits'), say('{{w1}}.'), say('Yes.')]);
        await ask('What is short?');
        await ask('And tomorrow?');
        expect(topics[1]?.previous).toBe('What is short?');
        const sent = JSON.stringify(calls.at(-1)?.messages);
        expect(sent).toContain('Space Mountain.');
        expect(sent).not.toContain('45 min');
    });

    it('keeps the words of different rounds apart', async () => {
        const looking = use('get_waits');
        const text = { type: 'text' as const, text: 'Let me look.', citations: null };
        const both = { ...looking, content: [text, ...looking.content] };
        const { events } = await setUp([both, say('Go now.')]).ask('Mickey?');
        expect(textOf(events)).toBe('Let me look. Go now.');
    });

    it('sends every round the earlier ones unchanged', async () => {
        const { ask, calls } = setUp([use('get_waits'), use('get_showtimes'), say('Done.')]);
        await ask('Mickey?');
        const [first, , third] = calls.map(({ messages }) => JSON.stringify(messages));
        expect(third?.startsWith(first?.slice(0, -1) ?? '?')).toBe(true);
    });
});
