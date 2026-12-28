import { gunzipSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { compress } from '../functions/src/compress';

const headers = { 'Cache-Control': 'public' };
const long = JSON.stringify(Array.from({ length: 500 }, (_, i) => ({ id: i, minutes: 40 })));

describe('compressing a reply', () => {
    it('shrinks a long one for whoever can read it', () => {
        const { body, headers: sent } = compress({ status: 200, headers, body: long }, true);
        expect(sent).toMatchObject({ ...headers, 'Content-Encoding': 'gzip' });
        expect(body.length).toBeLessThan(long.length / 4);
        expect(gunzipSync(body).toString()).toBe(long);
    });

    it.each([
        ['a visitor who cannot read it', long, false],
        ['a reply too short to gain by it', '{}', true],
    ])('sends it plain for %s', (_, body, accepted) => {
        const sent = compress({ status: 200, headers, body }, accepted);
        expect(sent.body).toBe(body);
        expect(sent.headers).not.toHaveProperty('Content-Encoding');
    });

    it('tells the CDN to keep the two kinds apart', () => {
        const plain = compress({ status: 200, headers, body: long }, false);
        expect(plain.headers['Vary']).toBe('Accept-Encoding');
    });
});
