import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAsk, readEvents } from '../page/guide-client';
import { loadStatus } from '../page/guide-status';
import type { GuideEvent } from '../shared/guide';

const bytes = (text: string) => new TextEncoder().encode(text);
const event = (value: unknown) => `data: ${JSON.stringify(value)}\n\n`;
const DONE: GuideEvent = { type: 'done' };
const UNAVAILABLE: GuideEvent = { type: 'stopped', reason: 'unavailable' };
const UNCHECKED: GuideEvent = { type: 'stopped', reason: 'unchecked' };
const URL = 'https://server.example/api/ask';
const QUESTION = { question: 'Why?', viewingAt: 5 };

function streamOf(chunks: readonly Uint8Array[]): ReadableStream<Uint8Array> {
    return new ReadableStream({
        start(controller) {
            chunks.forEach((chunk) => controller.enqueue(chunk));
            controller.close();
        },
    });
}

async function all(events: AsyncIterable<GuideEvent>): Promise<GuideEvent[]> {
    const found: GuideEvent[] = [];
    for await (const next of events) found.push(next);
    return found;
}

const answer = (...events: unknown[]) =>
    new Response(streamOf([bytes(events.map(event).join(''))]));
const noToken = (): Promise<string> => Promise.reject(new Error('not asked for'));
const asked = (getToken = noToken, signal = new AbortController().signal) =>
    all(createAsk(URL, getToken)(QUESTION, signal));

afterEach(() => vi.unstubAllGlobals());

describe('readEvents', () => {
    const events: GuideEvent[] = [
        { type: 'step', tool: 'waits', detail: 'Checked — 3 pm 🎢' },
        { type: 'scene', action: { kind: 'route', rides: ['a', 'b'] } },
        { type: 'text', delta: 'café' },
        DONE,
    ];
    const whole = bytes(`: keep-alive\n\n${events.map(event).join(': still here\n\n')}`);

    it('survives a split at every byte, including inside a character', async () => {
        for (let cut = 1; cut < whole.length; cut++) {
            const chunks = [whole.slice(0, cut), whole.slice(cut)];
            expect(await all(readEvents(streamOf(chunks)))).toEqual(events);
        }
    });

    it('reads many events from one chunk, or from one byte at a time', async () => {
        expect(await all(readEvents(streamOf([whole])))).toEqual(events);
        const single = [...whole].map((byte) => Uint8Array.of(byte));
        expect(await all(readEvents(streamOf(single)))).toEqual(events);
    });

    it('ignores unknown events and throws on broken JSON', async () => {
        const odd = event({ type: 'confetti' }) + event({ type: 'text' }) + event(DONE);
        expect(await all(readEvents(streamOf([bytes(odd)])))).toEqual([DONE]);
        await expect(all(readEvents(streamOf([bytes('data: {oops\n\n')])))).rejects.toThrow();
    });
});

describe('loadStatus', () => {
    it('asks without a query string and passes the answer on', async () => {
        const fetch = vi.fn().mockResolvedValue(Response.json({ open: true, siteKey: 'k' }));
        vi.stubGlobal('fetch', fetch);
        expect(await loadStatus()).toEqual({ open: true, siteKey: 'k' });
        expect(fetch.mock.calls[0]?.[0]).toBe('/api/guide');
    });

    it('passes on where to ask', async () => {
        const status = { open: true, siteKey: 'k', askUrl: URL };
        vi.stubGlobal('fetch', async () => Response.json(status));
        expect(await loadStatus()).toEqual(status);
    });

    it('takes any failure to mean the guide is closed', async () => {
        for (const reply of [
            () => Promise.reject(new Error('offline')),
            () => Promise.resolve(new Response('{"open":true}', { status: 500 })),
            () => Promise.resolve(new Response('<html>')),
            () => Promise.resolve(Response.json(null)),
        ]) {
            vi.stubGlobal('fetch', reply);
            expect(await loadStatus()).toEqual({ open: false });
        }
    });
});

describe('ask', () => {
    it('posts the question as JSON and yields what comes back', async () => {
        const fetch = vi.fn().mockResolvedValue(answer({ type: 'text', delta: 'Hi' }, DONE));
        vi.stubGlobal('fetch', fetch);
        expect(await asked()).toEqual([{ type: 'text', delta: 'Hi' }, DONE]);
        const [url, init] = fetch.mock.calls[0] ?? [];
        expect(url).toBe(URL);
        expect(init).toMatchObject({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(QUESTION),
        });
    });

    it('passes the human check once when asked to', async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(new Response(null, { status: 401 }))
            .mockResolvedValueOnce(answer(DONE));
        vi.stubGlobal('fetch', fetch);
        expect(await asked(() => Promise.resolve('tok'))).toEqual([DONE]);
        expect(JSON.parse(fetch.mock.calls[1]?.[1].body)).toEqual({
            ...QUESTION,
            turnstileToken: 'tok',
        });
    });

    it('sends the session it was given with the next question', async () => {
        const first = answer(DONE);
        first.headers.set('Guide-Session', 'pass');
        const fetch = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(answer(DONE));
        vi.stubGlobal('fetch', fetch);
        const ask = createAsk(URL, noToken);
        const { signal } = new AbortController();
        await all(ask(QUESTION, signal));
        await all(ask(QUESTION, signal));
        expect(fetch.mock.calls[0]?.[1].headers).not.toHaveProperty('Guide-Session');
        expect(fetch.mock.calls[1]?.[1].headers).toMatchObject({ 'Guide-Session': 'pass' });
    });

    it('gives up after a second 401', async () => {
        const fetch = vi.fn().mockImplementation(async () => new Response(null, { status: 401 }));
        vi.stubGlobal('fetch', fetch);
        expect(await asked(() => Promise.resolve('tok'))).toEqual([UNCHECKED]);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('says unavailable for failures and streams that just stop', async () => {
        const text = { type: 'text', delta: 'Half' } as const;
        for (const [reply, expected] of [
            [() => Promise.reject(new Error('offline')), [UNAVAILABLE]],
            [() => Promise.resolve(new Response(null, { status: 500 })), [UNAVAILABLE]],
            [() => Promise.resolve(answer(text)), [text, UNAVAILABLE]],
        ] as const) {
            vi.stubGlobal('fetch', reply);
            expect(await asked()).toEqual(expected);
        }
    });

    it('says so when the visitor does not finish the human check', async () => {
        vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 401 })));
        expect(await asked()).toEqual([UNCHECKED]);
    });

    it('ends quietly when aborted', async () => {
        const stop = new AbortController();
        vi.stubGlobal('fetch', () => {
            stop.abort();
            return Promise.reject(new DOMException('Aborted', 'AbortError'));
        });
        expect(await asked(noToken, stop.signal)).toEqual([]);
    });
});
