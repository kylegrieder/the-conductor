import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { describe, expect, it } from 'vitest';

import { serveGuide } from '../functions/src/guide/serve';
import { NOW } from './snapshot-fixture';

async function addressFor(headers: Readonly<Record<string, string>>): Promise<string | undefined> {
    let seen: string | undefined;
    const request = {
        method: 'POST',
        path: '/api/ask',
        headers: { 'content-type': 'application/json', ...headers },
        socket: { remoteAddress: '10.0.0.1' },
        body: { question: 'Why?', viewingAt: NOW, turnstileToken: 't' },
    } as unknown as IncomingMessage & { path: string };
    const response = Object.assign(new EventEmitter(), {
        writeHead() {},
        write() {},
        end() {},
    }) as unknown as ServerResponse;
    await serveGuide(request, response, {
        status: async () => ({ open: true }),
        sessionSecret: async () => 'not a real secret',
        isHuman: async (_token, address) => {
            seen = address;
            return false;
        },
        ask: async () => {},
        origins: [],
        now: () => NOW,
        newId: () => 'new',
    });
    return seen;
}

describe('the visitor’s address', () => {
    it('is the one Google added, whatever the caller claims', async () => {
        const claims = {
            'x-forwarded-for': '1.1.1.1, 203.0.113.7',
            'fastly-client-ip': '2.2.2.2',
        };
        expect(await addressFor(claims)).toBe('203.0.113.7');
    });

    it('comes from the connection when nothing was forwarded', async () => {
        expect(await addressFor({})).toBe('10.0.0.1');
    });
});
