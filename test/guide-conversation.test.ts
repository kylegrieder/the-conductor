import { describe, expect, it } from 'vitest';

import { createConversation, STOP_WORDS, type Entry } from '../page/guide-conversation';
import { createStore, freshState } from '../page/store';
import type { GuideEvent, GuideQuestion } from '../shared/guide';
import { NOW } from './snapshot-fixture';

function setup(...replies: readonly (readonly GuideEvent[])[]) {
    const store = createStore({ ...freshState(NOW), panel: 'ask' as const });
    const log: string[] = [];
    const busy: boolean[] = [];
    const asked: { question: GuideQuestion; signal: AbortSignal }[] = [];
    const addEntry = (question: string): Entry => {
        log.push(`Q ${question}`);
        return {
            step: (detail) => log.push(`step ${detail}`),
            text: (delta) => log.push(`text ${delta}`),
            plan: ({ day }) => log.push(`plan ${day}`),
            finish: (note) => log.push(`finish ${note ?? ''}`.trim()),
            plain: (answer) => log.push(`plain ${answer}`),
        };
    };
    const conversation = createConversation({
        store,
        addEntry,
        setBusy: (value) => busy.push(value),
        pause: async () => {},
        async *ask(question, signal) {
            asked.push({ question, signal });
            yield* replies[asked.length - 1] ?? [{ type: 'done' }];
        },
    });
    return { store, log, busy, asked, conversation };
}

describe('a question', () => {
    it('shows steps and text, then finishes', async () => {
        const { conversation, log, busy, asked } = setup([
            { type: 'step', tool: 'waits', detail: 'Checked every wait' },
            { type: 'text', delta: 'Go now.' },
            { type: 'done' },
        ]);
        await conversation.ask('  What now?  ');
        expect(log).toEqual(['Q What now?', 'step Checked every wait', 'text Go now.', 'finish']);
        expect(busy).toEqual([true, false]);
        expect(asked[0]?.question).toEqual({ question: 'What now?', viewingAt: NOW });
    });

    it('tells the rest of the page while its answer is on the way', async () => {
        const { conversation, store } = setup();
        const asking: boolean[] = [];
        store.subscribe((state) => asking.push(state.asking));
        await conversation.ask('What now?');
        expect(asking).toContain(true);
        expect(store.get().asking).toBe(false);
    });

    it('is not sent when blank', async () => {
        const { conversation, asked } = setup();
        await conversation.ask('   ');
        expect(asked).toEqual([]);
    });

    it('moves the park as the answer asks, and drops the old route', async () => {
        const { conversation, store } = setup(
            [
                { type: 'scene', action: { kind: 'route', rides: ['a', 'b'] } },
                { type: 'scene', action: { kind: 'fly', ride: 'a' } },
                { type: 'scene', action: { kind: 'time', at: NOW - 3_600_000 } },
                { type: 'done' },
            ],
            [{ type: 'done' }],
        );
        store.set({ park: 'dl', playing: 'day' });
        await conversation.ask('one');
        expect(store.get()).toMatchObject({
            route: ['a', 'b'],
            ride: 'a',
            park: undefined,
            at: NOW - 3_600_000,
            playing: undefined,
        });
        await conversation.ask('two');
        expect(store.get().route).toEqual([]);
    });

    it('cancels the one in progress', async () => {
        const { conversation, asked, log } = setup([{ type: 'text', delta: 'old' }]);
        const first = conversation.ask('one');
        const second = conversation.ask('two');
        await Promise.all([first, second]);
        expect(asked[0]?.signal.aborted).toBe(true);
        expect(log).not.toContain('text old');
        expect(log).toContain('finish Stopped.');
    });

    it('can be stopped', async () => {
        const { conversation, busy, asked } = setup();
        const asking = conversation.ask('one');
        conversation.cancel();
        await asking;
        expect(asked[0]?.signal.aborted).toBe(true);
        expect(busy.at(-1)).toBe(false);
    });
});

describe('the examples', () => {
    it('are asked of Claude like any question', async () => {
        const { conversation, asked } = setup();
        await conversation.example('broken', 'Which rides broke down today?');
        expect(asked[0]?.question.question).toBe('Which rides broke down today?');
    });

    it.each(['visitor_limit', 'budget_spent'] as const)(
        'are answered on the page after %s',
        async (reason) => {
            const { conversation, asked, log } = setup([{ type: 'stopped', reason }]);
            await conversation.ask('one');
            expect(log).toContain(`finish ${STOP_WORDS[reason]}`);
            await conversation.example('ride', 'What should I ride right now?');
            expect(asked).toHaveLength(1);
            expect(log.at(-1)).toMatch(/^plain .*park data/);
        },
    );

    it.each(['busy', 'unchecked'] as const)('still go to Claude after %s', async (reason) => {
        const { conversation, asked } = setup([{ type: 'stopped', reason }]);
        await conversation.ask('one');
        await conversation.example('ride', 'What should I ride right now?');
        expect(asked).toHaveLength(2);
    });
});

describe('a human check that never passes', () => {
    it('leaves the examples to the page from the second time', async () => {
        const unchecked: GuideEvent = { type: 'stopped', reason: 'unchecked' };
        const { conversation, asked, log } = setup([unchecked], [unchecked]);
        await conversation.ask('one');
        await conversation.example('ride', 'What should I ride?');
        expect(asked).toHaveLength(2);
        await conversation.example('ride', 'What should I ride?');
        expect(asked).toHaveLength(2);
        expect(log.at(-1)).toMatch(/^plain /);
    });
});

describe('asking again', () => {
    const busyNow: GuideEvent = { type: 'stopped', reason: 'busy' };

    it('waits for its own cancelled question to clear', async () => {
        const { conversation, asked, log } = setup(
            [{ type: 'text', delta: 'Slow' }],
            [busyNow],
            [busyNow],
            [{ type: 'text', delta: 'Here.' }, { type: 'done' }],
        );
        const first = conversation.ask('one');
        await Promise.all([first, conversation.ask('two')]);
        expect(asked).toHaveLength(4);
        expect(log.at(-2)).toBe('text Here.');
    });

    it('does not keep trying when someone else is in the way', async () => {
        const { conversation, asked, log } = setup([busyNow]);
        await conversation.ask('one');
        expect(asked).toHaveLength(1);
        expect(log.at(-1)).toBe(`finish ${STOP_WORDS.busy}`);
    });

    it('answers the examples itself while Claude is out of reach, and goes back after', async () => {
        const { conversation, asked, log } = setup(
            [{ type: 'stopped', reason: 'unavailable' }],
            [{ type: 'done' }],
        );
        await conversation.ask('one');
        await conversation.example('ride', 'What should I ride?');
        expect(log.at(-1)).toMatch(/^plain /);
        await conversation.ask('two');
        await conversation.example('ride', 'What should I ride?');
        expect(asked).toHaveLength(3);
    });

    it('flies to the same ride again', async () => {
        const fly: GuideEvent = { type: 'scene', action: { kind: 'fly', ride: 'a' } };
        const { conversation, store } = setup([fly], [fly]);
        await conversation.ask('one');
        const { flights } = store.get();
        await conversation.ask('two');
        expect(store.get().flights).toBe(flights + 1);
    });
});
