import { describe, expect, it } from 'vitest';

import { handleApi } from '../functions/src/api';

const full = { snapshot: async () => '{"version":1}' };
const empty = { snapshot: async () => null };

describe('handleApi', () => {
    it('serves the snapshot and lets the CDN keep it for a minute', async () => {
        const response = await handleApi({ method: 'GET', path: '/api/park' }, full);
        expect(response).toMatchObject({ status: 200, body: '{"version":1}' });
        expect(response.headers['Cache-Control']).toBe('public, max-age=60, s-maxage=60');
    });

    it('asks visitors to retry before any data exists', async () => {
        const response = await handleApi({ method: 'GET', path: '/api/park' }, empty);
        expect(response).toMatchObject({ status: 503, body: '{"error":"warming_up"}' });
        expect(response.headers).toMatchObject({
            'Retry-After': '15',
            'Cache-Control': 'no-store',
        });
    });

    it('refuses other methods', async () => {
        const response = await handleApi({ method: 'POST', path: '/api/park' }, full);
        expect(response.status).toBe(405);
        expect(response.headers.Allow).toBe('GET, HEAD');
    });

    it('answers an unknown path with 404', async () => {
        const response = await handleApi({ method: 'GET', path: '/api/other' }, full);
        expect(response).toMatchObject({ status: 404, body: '{"error":"not_found"}' });
    });

    it.each(['/api/park', '/api/other'])('keeps %s to this site', async (path) => {
        const { headers } = await handleApi({ method: 'GET', path }, full);
        expect(headers['X-Content-Type-Options']).toBe('nosniff');
        expect(headers['Cross-Origin-Resource-Policy']).toBe('same-origin');
        expect(Object.keys(headers).join()).not.toMatch(/access-control/i);
    });
});
