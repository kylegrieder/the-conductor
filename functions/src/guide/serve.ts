import type { IncomingMessage, ServerResponse } from 'node:http';

import { log } from '../log';
import { handleGuide, type GuideDeps } from './http';

type Incoming = IncomingMessage & { readonly path: string; readonly body?: unknown };

const hopsOf = ({ headers }: IncomingMessage): readonly string[] =>
    String(headers['x-forwarded-for'] ?? '')
        .split(',')
        .map((hop) => hop.trim())
        .filter(Boolean);

// Google adds the caller's address last, and a caller can only invent the ones before it.
const addressOf = (request: IncomingMessage): string =>
    hopsOf(request).at(-1) ?? request.socket.remoteAddress ?? '';

export async function serveGuide(
    request: Incoming,
    response: ServerResponse,
    deps: GuideDeps,
): Promise<void> {
    const left = new AbortController();
    response.on('close', () => left.abort());
    const { method = 'GET', path, headers, body } = request;
    const address = addressOf(request);
    // More than one hop from an ordinary browser would mean the last is not the visitor.
    if (path === '/api/ask') log('info', 'guide.asked', { method, hops: hopsOf(request).length });
    try {
        await handleGuide(
            { method, path, headers, address, body },
            {
                start: (status, given) => void response.writeHead(status, given),
                write: (text) => void response.write(text),
                end: () => void response.end(),
                left: left.signal,
            },
            deps,
        );
    } catch (err) {
        log('error', 'guide.failed', { error: err instanceof Error ? err.message : 'unknown' });
        if (!response.headersSent) response.writeHead(503, { 'Cache-Control': 'no-store' });
        response.end();
    }
}
