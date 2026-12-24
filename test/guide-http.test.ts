import { describe, expect, it } from 'vitest';

import { handleGuide, type GuideDeps, type GuideRequest } from '../functions/src/guide/http';
import { issue, visitorKey } from '../functions/src/guide/session';
import type { GuideStatus } from '../shared/guide';
import { NOW } from './snapshot-fixture';

const SECRET = 'a test secret, not a real one';
const COOKIE = `__session=${issue('s1', visitorKey('203.0.113.7', NOW, SECRET), NOW, SECRET)}`;
const BODY = { question: ' How long is Space Mountain? ', viewingAt: NOW };

function call(
    over: Partial<GuideRequest> = {},
    status: GuideStatus = { open: true, siteKey: 'k' },
) {
    const written: string[] = [];
    const sent: { status?: number; headers: Record<string, string> } = { headers: {} };
    const asked: unknown[] = [];
    const checked: string[] = [];
    const deps: GuideDeps = {
        status: async () => status,
        sessionSecret: async () => SECRET,
        isHuman: async (token) => {
            checked.push(token);
            return token === 'good';
        },
        ask: async (question, send) => {
            asked.push(question);
            send({ type: 'done' });
        },
        now: () => NOW,
        newId: () => 'new',
    };
    const request: GuideRequest = {
        method: 'POST',
        path: '/api/ask',
        headers: { cookie: COOKIE, 'content-type': 'application/json' },
        address: '203.0.113.7',
        body: BODY,
        ...over,
    };
    const response = {
        start(code: number, headers: Readonly<Record<string, string>>) {
            sent.status = code;
            Object.assign(sent.headers, headers);
        },
        write: (text: string) => void written.push(text),
        end() {},
        left: new AbortController().signal,
    };
    const finished = handleGuide(request, response, deps);
    return finished.then(() => ({ ...sent, body: written.join(''), asked, checked }));
}
const headers = (extra: Record<string, string>) => ({
    'content-type': 'application/json',
    ...extra,
});

describe('handleGuide', () => {
    it('tells the page whether the guide is open', async () => {
        const open = await call({ method: 'GET', path: '/api/guide' });
        expect(JSON.parse(open.body)).toEqual({ open: true, siteKey: 'k' });
        const shut = await call({ path: '/api/ask' }, { open: false });
        expect(shut).toMatchObject({ status: 404, asked: [] });
    });

    it('streams the answer to a known visitor', async () => {
        const { status, asked, body, headers: got } = await call();
        expect(status).toBe(200);
        expect(got['Content-Type']).toBe('text/event-stream; charset=utf-8');
        expect(got['Cache-Control']).toBe('no-store');
        expect(body).toBe('data: {"type":"done"}\n\n');
        expect(asked).toEqual([
            expect.objectContaining({ question: 'How long is Space Mountain?', session: 's1' }),
        ]);
        expect(JSON.stringify(asked)).not.toContain('203.0.113.7');
    });

    it('wants a human check from anyone new, and then remembers them', async () => {
        expect(await call({ headers: headers({}) })).toMatchObject({ status: 401, asked: [] });
        const bad = await call({ headers: headers({}), body: { ...BODY, turnstileToken: 'bad' } });
        expect(bad).toMatchObject({ status: 401, asked: [] });
        const good = await call({
            headers: headers({}),
            body: { ...BODY, turnstileToken: 'good' },
        });
        expect(good.status).toBe(200);
        expect(good.headers['Set-Cookie']).toMatch(
            /^__session=new\..*; Max-Age=1800; Path=\/api; HttpOnly; Secure; SameSite=Strict$/,
        );
    });

    it('wants another human check when a session turns up at another address', async () => {
        expect(await call({ address: '203.0.113.8' })).toMatchObject({ status: 401, asked: [] });
    });

    it('refuses questions of the wrong shape before checking anything else', async () => {
        const bodies = [
            {},
            { ...BODY, question: '   ' },
            { ...BODY, question: 'x'.repeat(301) },
            { ...BODY, viewingAt: 'now' },
        ];
        for (const body of bodies) {
            expect(await call({ body })).toMatchObject({ status: 400, asked: [], checked: [] });
        }
    });

    it('refuses other methods, other sites and other kinds of request', async () => {
        expect((await call({ method: 'GET' })).status).toBe(405);
        const elsewhere = { cookie: COOKIE, 'sec-fetch-site': 'cross-site' };
        expect((await call({ headers: headers(elsewhere) })).status).toBe(403);
        const form = { cookie: COOKIE, 'content-type': 'text/plain' };
        expect((await call({ headers: form })).status).toBe(415);
    });
});
