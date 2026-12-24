import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTurnstile } from '../page/turnstile';

type Options = Readonly<Record<string, unknown>> & {
    callback(token: string): void;
    'error-callback'(): boolean;
    'before-interactive-callback'(): void;
    'after-interactive-callback'(): void;
};

const SOURCE = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function setup() {
    const scripts: { src: string; onload?: () => void; onerror?: () => void; remove(): void }[] =
        [];
    const rendered: Options[] = [];
    const removed: string[] = [];
    const window: { turnstile?: unknown } = {};
    vi.stubGlobal('window', window);
    vi.stubGlobal('document', {
        createElement: () => ({ src: '', remove() {} }),
        head: { append: (script: (typeof scripts)[number]) => scripts.push(script) },
    });
    const arrive = async () => {
        window.turnstile = {
            render: (_: unknown, options: Options) => `w${rendered.push(options)}`,
            remove: (id: string) => removed.push(id),
        };
        scripts.at(-1)?.onload?.();
        await vi.advanceTimersByTimeAsync(0);
    };
    const prompts: boolean[] = [];
    const getToken = createTurnstile({} as HTMLElement, 'site', (needed) => prompts.push(needed));
    return { scripts, rendered, removed, prompts, arrive, getToken };
}

const live = () => new AbortController().signal;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('the human check', () => {
    it('loads the script only when a token is first wanted, and only once', async () => {
        const { scripts, rendered, removed, arrive, getToken } = setup();
        expect(scripts).toHaveLength(0);
        const first = getToken(live());
        expect(scripts.map(({ src }) => src)).toEqual([SOURCE]);
        await arrive();
        expect(rendered[0]).toMatchObject({
            sitekey: 'site',
            appearance: 'interaction-only',
            action: 'ask',
            theme: 'dark',
        });
        rendered[0]?.callback('one');
        await expect(first).resolves.toBe('one');
        const second = getToken(live());
        await vi.advanceTimersByTimeAsync(0);
        rendered[1]?.callback('two');
        await expect(second).resolves.toBe('two');
        expect(scripts).toHaveLength(1);
        expect(removed).toEqual(['w1', 'w2']);
    });

    it('says when the visitor has a box to tick, and when that is over', async () => {
        const { rendered, prompts, arrive, getToken } = setup();
        const token = getToken(live());
        await arrive();
        expect(prompts).toEqual([]);
        rendered[0]?.['before-interactive-callback']();
        expect(prompts).toEqual([true]);
        rendered[0]?.['after-interactive-callback']();
        expect(prompts).toEqual([true, false]);
        rendered[0]?.callback('one');
        await token;
        rendered[0]?.['before-interactive-callback']();
        expect(prompts.at(-1)).toBe(false);
    });

    it('rejects on an error and takes the widget away', async () => {
        const { rendered, removed, arrive, getToken } = setup();
        const token = expect(getToken(live())).rejects.toThrow();
        await arrive();
        expect(rendered[0]?.['error-callback']()).toBe(true);
        await token;
        expect(removed).toEqual(['w1']);
    });

    it('gives up after a minute, or as soon as the question is cancelled', async () => {
        const { removed, arrive, getToken } = setup();
        const slow = expect(getToken(live())).rejects.toThrow();
        await arrive();
        await vi.advanceTimersByTimeAsync(60_000);
        await slow;
        const stop = new AbortController();
        const cancelled = expect(getToken(stop.signal)).rejects.toThrow();
        await vi.advanceTimersByTimeAsync(0);
        stop.abort();
        await cancelled;
        expect(removed).toEqual(['w1', 'w2']);
    });

    it('tries the script again after it fails to load', async () => {
        const { scripts, getToken } = setup();
        const failed = expect(getToken(live())).rejects.toThrow();
        scripts[0]?.onerror?.();
        await failed;
        void getToken(live()).catch(() => undefined);
        expect(scripts).toHaveLength(2);
    });
});
