import { describe, expect, it } from 'vitest';

import { LIMITS } from '../functions/src/guide/limits';
import { createModel, ModelFailure } from '../functions/src/guide/model';
import { UnknownReference } from '../functions/src/guide/references';

const sse = (events: readonly { type: string }[]) =>
    events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');
const usage = { input_tokens: 10, output_tokens: 1 };
const answer = sse([
    {
        type: 'message_start',
        message: { id: 'm', type: 'message', role: 'assistant', content: [], usage },
    },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hi' } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 5 } },
    { type: 'message_stop' },
] as { type: string }[]);

function model(body: string, status = 200, type = 'text/event-stream') {
    const sent: Record<string, unknown>[] = [];
    const made = createModel({ apiKey: 'not a real key' }, async (_url, init) => {
        sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return new Response(body, { status, headers: { 'content-type': type } });
    });
    const round = (onText: (delta: string) => void, final = false) =>
        made.round(
            { messages: [{ role: 'user', content: 'Hi' }], final },
            onText,
            new AbortController().signal,
        );
    return { round, sent };
}

describe('the real model client', () => {
    it('streams text and prices the round', async () => {
        const { round, sent } = model(answer);
        const heard: string[] = [];
        const reply = await round((delta) => heard.push(delta), true);
        expect(heard).toEqual(['Hi']);
        expect(reply).toMatchObject({ stop: 'end_turn', cost: 10 * 4 + 5 * 20 });
        expect(sent[0]).toMatchObject({
            max_tokens: LIMITS.outputTokens,
            tool_choice: { type: 'none' },
        });
    });

    it('charges nothing for a request that was refused, and says why', async () => {
        const body = JSON.stringify({ type: 'error', error: { type: 'authentication_error' } });
        const { round, sent } = model(body, 401, 'application/json');
        const failed = await round(() => {}).catch((err: unknown) => err);
        expect(failed).toBeInstanceOf(ModelFailure);
        expect(failed).toMatchObject({ cost: 0, reason: expect.stringContaining('401') });
        expect(sent).toHaveLength(1);
    });

    it('names an unknown reference, and charges the round at its most', async () => {
        const failed = await model(answer)
            .round(() => {
                throw new UnknownReference('{{w9}}');
            })
            .catch((err: unknown) => err);
        expect(failed).toMatchObject({ cost: LIMITS.roundMax, reason: 'unknown reference' });
    });
});
