import { describe, expect, it } from 'vitest';

import { LIMITS } from '../functions/src/guide/limits';
import { createModel } from '../functions/src/guide/model';
import { googleSignIn } from '../functions/src/guide/sign-in';

const IDS = { rule: 'fdrl_test', organization: 'org-test', workspace: 'wrkspc_test' };
const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });
const reply = {
    id: 'm',
    type: 'message',
    role: 'assistant',
    stop_reason: 'end_turn',
    content: [{ type: 'text', text: '{"topic":"disney"}' }],
    usage: { input_tokens: 10, output_tokens: 1 },
};

interface Answers {
    readonly google?: () => Response;
    readonly exchange?: () => Response;
}

function signedIn({ google, exchange }: Answers = {}) {
    const seen: { url: string; headers: Headers; body: string }[] = [];
    const fetcher: typeof fetch = async (input, init) => {
        const url = String(input instanceof Request ? input.url : input);
        seen.push({ url, headers: new Headers(init?.headers), body: String(init?.body ?? '') });
        if (url.startsWith('http://metadata.google.internal/')) {
            return google?.() ?? new Response('google-token\n');
        }
        if (url.endsWith('/v1/oauth/token')) {
            const token = { access_token: 'short-lived', token_type: 'Bearer', expires_in: 600 };
            return exchange?.() ?? json(token);
        }
        return json(reply);
    };
    const model = createModel({ credentials: googleSignIn(IDS, fetcher) }, fetcher);
    const ask = () =>
        model.topic('Is Space Mountain open?', undefined, new AbortController().signal);
    const sentTo = (part: string) => seen.filter(({ url }) => url.includes(part));
    return { ask, sentTo };
}

describe('signing in to Claude as the site’s Google account', () => {
    it('asks Google for a token meant only for Claude', async () => {
        const { ask, sentTo } = signedIn();
        await ask();
        const [request] = sentTo('metadata.google.internal');
        const asked = new URL(request?.url ?? '').searchParams;
        expect(asked.get('audience')).toBe('https://api.anthropic.com');
        expect(asked.get('format')).toBe('full');
        expect(request?.headers.get('metadata-flavor')).toBe('Google');
    });

    it('swaps it for a token in the capped workspace', async () => {
        const { ask, sentTo } = signedIn();
        await ask();
        expect(JSON.parse(sentTo('/v1/oauth/token')[0]?.body ?? '')).toMatchObject({
            assertion: 'google-token',
            federation_rule_id: IDS.rule,
            organization_id: IDS.organization,
            workspace_id: IDS.workspace,
        });
    });

    it('sends the short-lived token and no key', async () => {
        const { ask, sentTo } = signedIn();
        expect(await ask()).toMatchObject({ disney: true });
        const headers = sentTo('/v1/messages')[0]?.headers;
        expect(headers?.get('authorization')).toBe('Bearer short-lived');
        expect(headers?.has('x-api-key')).toBe(false);
    });

    it('signs in once for several questions', async () => {
        const { ask, sentTo } = signedIn();
        await ask();
        await ask();
        expect(sentTo('/v1/messages')).toHaveLength(2);
        expect(sentTo('/v1/oauth/token')).toHaveLength(1);
    });

    it.each([
        [
            'Claude refuses the sign-in',
            { exchange: () => json({ error: 'no' }, 401) },
            'sign-in 401',
        ],
        ['Google gives no token', { google: () => new Response('', { status: 404 }) }, 'sign-in'],
    ])('charges nothing when %s', async (_name, answers, reason) => {
        const { ask, sentTo } = signedIn(answers);
        const failed = await ask().catch((err: unknown) => err);
        expect(failed).toMatchObject({ cost: 0, reason });
        expect(sentTo('/v1/messages')).toHaveLength(0);
    });

    it('still charges when the connection breaks after signing in', async () => {
        const broken: typeof fetch = async () => {
            throw new TypeError('socket closed');
        };
        const credentials = async () => ({ token: 'short-lived', expiresAt: null });
        const failed = await createModel({ credentials }, broken)
            .topic('Hi', undefined, new AbortController().signal)
            .catch((err: unknown) => err);
        expect(failed).toMatchObject({ cost: LIMITS.topicMax, reason: 'connection' });
    });
});
