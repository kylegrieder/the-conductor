import { describe, expect, it, vi } from 'vitest';

import { createFeedClient } from '../functions/src/feed/client';
import { rememberKey } from '../functions/src/feed/parky-key';

const KEY = `pk_live_${'a1'.repeat(16)}`;
const HOUR = 3_600_000;

type Call = readonly [url: string, init: RequestInit | undefined];

function fetcherWith(answer: (key: string | null) => Response) {
    const calls: Call[] = [];
    const fetcher = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        calls.push([String(url), init]);
        return answer(new Headers(init?.headers).get('authorization'));
    });
    return {
        fetcher,
        keys: () => calls.map(([, init]) => new Headers(init?.headers).get('authorization')),
    };
}

describe('the Parky key', () => {
    it('goes to Parky and to nobody else', async () => {
        const { fetcher, keys } = fetcherWith(() => Response.json({}));
        const client = createFeedClient(fetcher, KEY);
        await client.parkyWaits('dl');
        await client.parkyShows('dl');
        await client.parkyCrowds('dca');
        await client.live('dl');
        await client.weather();
        await client.traffic();
        expect(keys()).toEqual([...Array(3).fill(`Bearer ${KEY}`), null, null, null]);
    });

    it('is left out when there is none', async () => {
        const { fetcher, keys } = fetcherWith(() => Response.json({}));
        await createFeedClient(fetcher).parkyWaits('dl');
        expect(keys()).toEqual([null]);
    });

    it('is dropped when Parky refuses it, and the question asked again', async () => {
        const { fetcher, keys } = fetcherWith((key) =>
            key ? new Response('', { status: 401 }) : Response.json({ ok: true }),
        );
        expect(await createFeedClient(fetcher, KEY).parkyWaits('dl')).toEqual({ ok: true });
        expect(keys()).toEqual([`Bearer ${KEY}`, null]);
    });

    it('is not blamed for any other failure', async () => {
        const { fetcher } = fetcherWith(() => new Response('', { status: 429 }));
        await expect(createFeedClient(fetcher, KEY).parkyWaits('dl')).rejects.toThrow(/429/);
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
});

describe('remembering the key', () => {
    it('reads it once an hour', async () => {
        const read = vi.fn(async () => KEY);
        const key = rememberKey(read);
        expect(await key(0)).toBe(KEY);
        await key(HOUR - 1);
        expect(read).toHaveBeenCalledTimes(1);
        await key(HOUR);
        expect(read).toHaveBeenCalledTimes(2);
    });

    it('does without one that is missing or that is not a key', async () => {
        const missing = rememberKey(async () => {
            throw new Error('Secret answered 404');
        });
        expect(await missing(0)).toBeNull();
        expect(await rememberKey(async () => 'pk_live_a\nb')(0)).toBeNull();
    });
});
