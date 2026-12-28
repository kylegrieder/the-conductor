import { describe, expect, it, vi } from 'vitest';

import { handleApi, rememberSnapshot } from '../functions/src/api';

const full = { snapshot: async () => '{"version":1}' };
const empty = { snapshot: async () => null };
const serving = (park: typeof full | typeof empty, rides: typeof full | typeof empty) => ({
    '/api/park': park,
    '/api/rides': rides,
    '/api/records': { snapshot: async () => '{"days":[]}' },
});

describe('handleApi', () => {
    it('serves the snapshot and lets the CDN keep it for a minute', async () => {
        const response = await handleApi(
            { method: 'GET', path: '/api/park' },
            serving(full, empty),
        );
        expect(response).toMatchObject({ status: 200, body: '{"version":1}' });
        expect(response.headers['Cache-Control']).toBe('public, max-age=60, s-maxage=60');
    });

    it('serves the ride data from its own store', async () => {
        const rides = { snapshot: async () => '{"rides":1}' };
        const response = await handleApi(
            { method: 'GET', path: '/api/rides' },
            serving(full, rides),
        );
        expect(response).toMatchObject({ status: 200, body: '{"rides":1}' });
        const none = await handleApi({ method: 'GET', path: '/api/rides' }, serving(full, empty));
        expect(none.status).toBe(503);
    });

    it('serves the record book', async () => {
        const request = { method: 'GET', path: '/api/records' };
        const response = await handleApi(request, serving(full, empty));
        expect(response).toMatchObject({ status: 200, body: '{"days":[]}' });
    });

    it('asks visitors to retry before any data exists', async () => {
        const response = await handleApi(
            { method: 'GET', path: '/api/park' },
            serving(empty, empty),
        );
        expect(response).toMatchObject({ status: 503, body: '{"error":"warming_up"}' });
        expect(response.headers).toMatchObject({
            'Retry-After': '15',
            'Cache-Control': 'no-store',
        });
    });

    it('refuses a query string, which would get past the CDN', async () => {
        const request = { method: 'GET', path: '/api/park', hasQuery: true };
        const response = await handleApi(request, serving(full, empty));
        expect(response).toMatchObject({ status: 400, body: '{"error":"no_query_allowed"}' });
    });

    it('refuses other methods', async () => {
        const response = await handleApi(
            { method: 'POST', path: '/api/park' },
            serving(full, empty),
        );
        expect(response.status).toBe(405);
        expect(response.headers.Allow).toBe('GET, HEAD');
    });

    it('answers an unknown path with 404', async () => {
        const response = await handleApi(
            { method: 'GET', path: '/api/other' },
            serving(full, empty),
        );
        expect(response).toMatchObject({ status: 404, body: '{"error":"not_found"}' });
    });

    it.each(['/api/park', '/api/other'])('keeps %s to this site', async (path) => {
        const { headers } = await handleApi({ method: 'GET', path }, serving(full, empty));
        expect(headers['X-Content-Type-Options']).toBe('nosniff');
        expect(headers['Cross-Origin-Resource-Policy']).toBe('same-origin');
        expect(Object.keys(headers).join()).not.toMatch(/access-control/i);
    });
});

describe('rememberSnapshot', () => {
    it('reads storage again only after 30 seconds', async () => {
        let now = 0;
        const snapshot = vi.fn(async () => 'data');
        const store = rememberSnapshot({ snapshot }, () => now);
        await Promise.all([store.snapshot(), store.snapshot()]);
        now = 29_999;
        expect(await store.snapshot()).toBe('data');
        expect(snapshot).toHaveBeenCalledTimes(1);
        now = 30_000;
        await store.snapshot();
        expect(snapshot).toHaveBeenCalledTimes(2);
    });

    it('does not remember missing data or a failure', async () => {
        const snapshot = vi
            .fn<() => Promise<string | null>>()
            .mockResolvedValueOnce(null)
            .mockRejectedValueOnce(new Error('down'))
            .mockResolvedValue('data');
        const store = rememberSnapshot({ snapshot }, () => 0);
        expect(await store.snapshot()).toBeNull();
        await expect(store.snapshot()).rejects.toThrow('down');
        expect(await store.snapshot()).toBe('data');
    });
});
