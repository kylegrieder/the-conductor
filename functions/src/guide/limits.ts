// Money is counted in whole millionths of a dollar, so sums never drift.
export const DOLLAR = 1_000_000;
const MINUTE = 60_000;

export const GUIDE_MODEL = 'claude-opus-5-6';
export const TOPIC_MODEL = 'claude-haiku-5-5';

export const LIMITS = {
    rounds: 4,
    outputTokens: 2000,
    inputTokens: 12_000,
    roundMax: 0.1 * DOLLAR,
    topicMax: 0.005 * DOLLAR,
    reserved: 0.45 * DOLLAR,
    visitorDay: 0.75 * DOLLAR,
    siteDay: 3 * DOLLAR,
    siteMonth: 45 * DOLLAR,
    windowMs: 10 * MINUTE,
    perWindow: 12,
    perDay: 30,
    openPerVisitor: 2,
    // The function ends every request after 60 seconds.
    answerMs: 50_000,
    // Longer than any answer can take, so only a question whose server died is ever this old.
    reservationMs: 2 * MINUTE,
    sessionMs: 30 * MINUTE,
} as const;

interface Prices {
    readonly input: number;
    readonly cacheWrite: number;
    readonly cacheRead: number;
    readonly output: number;
}

// Dollars per million tokens, which is the same as millionths of a dollar per token.
const PRICES: Readonly<Record<typeof GUIDE_MODEL | typeof TOPIC_MODEL, Prices>> = {
    [GUIDE_MODEL]: { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 },
    [TOPIC_MODEL]: { input: 0.1, cacheWrite: 0.125, cacheRead: 0.1, output: 0.5 },
};

export interface Usage {
    readonly input_tokens: number;
    readonly output_tokens: number;
    readonly cache_creation_input_tokens?: number | null;
    readonly cache_read_input_tokens?: number | null;
}

export function costOf(model: keyof typeof PRICES, usage: Usage): number {
    const prices = PRICES[model];
    return Math.ceil(
        usage.input_tokens * prices.input +
            (usage.cache_creation_input_tokens ?? 0) * prices.cacheWrite +
            (usage.cache_read_input_tokens ?? 0) * prices.cacheRead +
            usage.output_tokens * prices.output,
    );
}
