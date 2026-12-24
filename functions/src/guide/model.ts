import Anthropic, { type ClientOptions } from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import { costOf, GUIDE_MODEL, LIMITS, TOPIC_MODEL } from './limits';
import { GUIDE_RULES, TOPIC_RULES } from './prompt';
import { UnknownReference } from './references';
import { SignInFailed } from './sign-in';
import { TOOLS } from './tools';

export type Message = Anthropic.MessageParam;

export interface Round {
    readonly content: Anthropic.ContentBlock[];
    readonly stop: string | null;
    readonly cost: number;
}

export interface Model {
    topic(
        question: string,
        previous: string | undefined,
        signal: AbortSignal,
    ): Promise<{ readonly disney: boolean; readonly cost: number }>;
    round(
        request: { readonly messages: Message[]; readonly final: boolean },
        onText: (delta: string) => void,
        signal: AbortSignal,
    ): Promise<Round>;
}

// Carries what a failed call may have cost, so it can still be charged.
export class ModelFailure extends Error {
    constructor(
        readonly cost: number,
        readonly reason = 'connection',
        options?: ErrorOptions,
    ) {
        super('The model call failed', options);
    }
}

const Topic = z.object({ topic: z.enum(['disney', 'other']) });

const TOOL_LIST = TOOLS.map(({ name, description, schema }) => ({
    name,
    description,
    input_schema: schema as Anthropic.Tool.InputSchema,
}));

// About three characters a token is a cautious guess, so the real count comes in under it.
export const tokensIn = (value: unknown): number => Math.ceil(JSON.stringify(value).length / 3);
// The API adds its own short instructions on using tools, which are billed too.
const HIDDEN_TOKENS = 300;
export const FIXED_TOKENS = tokensIn([GUIDE_RULES, TOOL_LIST]) + HIDDEN_TOKENS;

// The SDK wraps errors thrown while it signs in or hands over text, sometimes more than once.
function* causesOf(err: unknown): Generator<unknown> {
    for (let at = err; at instanceof Error; at = at.cause) yield at;
}

// A refused request costs nothing, but one that broke off part way may have been billed.
function failure(err: unknown, most: number): ModelFailure {
    const refused = err instanceof Anthropic.APIError && typeof err.status === 'number';
    for (const cause of causesOf(err)) {
        if (cause instanceof UnknownReference) {
            return new ModelFailure(most, 'unknown reference', { cause: err });
        }
        if (cause instanceof SignInFailed) return new ModelFailure(0, cause.reason, { cause: err });
    }
    const reason = refused ? `${err.status} ${err.type ?? ''}`.trim() : 'connection';
    return new ModelFailure(refused ? 0 : most, reason, { cause: err });
}

export type ClaudeAuth = Pick<ClientOptions, 'apiKey' | 'credentials'>;

export function createModel(auth: ClaudeAuth, fetcher?: typeof fetch): Model {
    // The SDK's own retries could bill one round twice.
    const client = new Anthropic({
        ...auth,
        maxRetries: 0,
        timeout: LIMITS.answerMs,
        fetch: fetcher,
    });
    return {
        async topic(question, previous, signal) {
            const content = JSON.stringify({ previous_question: previous ?? null, question });
            try {
                const reply = await client.messages.create(
                    {
                        model: TOPIC_MODEL,
                        max_tokens: 200,
                        thinking: { type: 'disabled' },
                        system: TOPIC_RULES,
                        messages: [{ role: 'user', content }],
                        output_config: { format: zodOutputFormat(Topic) },
                    },
                    { signal },
                );
                const text = reply.content.find((block) => block.type === 'text')?.text ?? '';
                const answered = reply.stop_reason === 'end_turn';
                return {
                    disney: answered && readTopic(text) === 'disney',
                    cost: costOf(TOPIC_MODEL, reply.usage),
                };
            } catch (err) {
                throw failure(err, LIMITS.topicMax);
            }
        },
        async round({ messages, final }, onText, signal) {
            try {
                const stream = client.messages.stream(
                    {
                        model: GUIDE_MODEL,
                        max_tokens: LIMITS.outputTokens,
                        thinking: { type: 'adaptive' },
                        output_config: { effort: 'low' },
                        cache_control: { type: 'ephemeral' },
                        system: GUIDE_RULES,
                        // Always the same list, because changing it would void earlier thinking.
                        tools: TOOL_LIST,
                        tool_choice: { type: final ? 'none' : 'auto' },
                        messages,
                    },
                    { signal },
                );
                stream.on('text', onText);
                const { content, stop_reason: stop, usage } = await stream.finalMessage();
                return { content, stop, cost: costOf(GUIDE_MODEL, usage) };
            } catch (err) {
                throw failure(err, LIMITS.roundMax);
            }
        },
    };
}

export function readTopic(text: string): 'disney' | 'other' {
    try {
        return Topic.parse(JSON.parse(text)).topic;
    } catch {
        return 'other';
    }
}
